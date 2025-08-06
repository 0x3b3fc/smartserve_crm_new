import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';

import { User } from '../../users/entities/user.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { Role } from '../../roles/entities/role.entity';
import { Permission } from '../../permissions/entities/permission.entity';
import { UserRole } from '../../users/entities/user-role.entity';
import { RolePermission } from '../../permissions/entities/role-permission.entity';

import { LoginDto } from '../dtos/login.dto';
import { RegisterDto } from '../dtos/register.dto';
import { MfaSetupDto, MfaType } from '../dtos/mfa-setup.dto';
import { ChangePasswordDto } from '../dtos/change-password.dto';
import { ResetPasswordDto } from '../dtos/reset-password.dto';

import { EmailService } from '../../shared/services/email.service';
import { RedisService } from '../../shared/services/redis.service';

export interface JwtPayload {
  sub: string;
  email: string;
  organizationId: string;
  permissions: string[];
  mfaEnabled: boolean;
  mfaVerified: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    organizationId: string;
    requiresMfa: boolean;
    mfaEnabled: boolean;
    permissions: string[];
  };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly redisService: RedisService,
  ) {}

  async login(email: string, password: string, organizationId?: string): Promise<AuthResponse> {
    // Find user by email
    const user = await this.userRepository.findOne({
      where: { email },
      relations: ['organization', 'userRoles', 'userRoles.role'],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user belongs to the specified organization
    if (organizationId && user.organizationId !== organizationId) {
      throw new UnauthorizedException('Invalid organization');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    // Check if email is verified
    if (!user.emailVerified) {
      throw new UnauthorizedException('Email not verified');
    }

    // Get user permissions
    const permissions = await this.getUserPermissions(user.id);

    // Check if MFA is required
    const requiresMfa = user.mfaEnabled && !user.mfaVerified;

    // Generate tokens
    const accessToken = await this.generateAccessToken(user, permissions);
    const refreshToken = await this.generateRefreshToken(user.id);

    // Update last login
    await this.userRepository.update(user.id, {
      lastLoginAt: new Date(),
      loginAttempts: 0,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        organizationId: user.organizationId,
        requiresMfa,
        mfaEnabled: user.mfaEnabled,
        permissions,
      },
    };
  }

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const { email, password, firstName, lastName, phone, organizationId, companyName } = registerDto;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create or get organization
    let organization: Organization;
    if (organizationId) {
      organization = await this.organizationRepository.findOne({
        where: { id: organizationId },
      });
      if (!organization) {
        throw new NotFoundException('Organization not found');
      }
    } else if (companyName) {
      organization = this.organizationRepository.create({
        name: companyName,
        slug: this.generateSlug(companyName),
        isActive: true,
      });
      await this.organizationRepository.save(organization);
    } else {
      throw new BadRequestException('Either organizationId or companyName is required');
    }

    // Create user
    const user = this.userRepository.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      phone,
      organizationId: organization.id,
      emailVerificationToken: crypto.randomBytes(32).toString('hex'),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    });

    await this.userRepository.save(user);

    // Assign default role
    const defaultRole = await this.roleRepository.findOne({
      where: { name: 'user', organizationId: organization.id },
    });

    if (defaultRole) {
      const userRole = this.userRoleRepository.create({
        userId: user.id,
        roleId: defaultRole.id,
        organizationId: organization.id,
      });
      await this.userRoleRepository.save(userRole);
    }

    // Send verification email
    await this.emailService.sendEmailVerification(user.email, user.emailVerificationToken);

    // Get user permissions
    const permissions = await this.getUserPermissions(user.id);

    // Generate tokens
    const accessToken = await this.generateAccessToken(user, permissions);
    const refreshToken = await this.generateRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        organizationId: user.organizationId,
        requiresMfa: false,
        mfaEnabled: false,
        permissions,
      },
    };
  }

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      // Check if refresh token is blacklisted
      const isBlacklisted = await this.redisService.get(`blacklist:${refreshToken}`);
      if (isBlacklisted) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const user = await this.userRepository.findOne({
        where: { id: payload.sub },
        relations: ['organization'],
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('User not found or inactive');
      }

      const permissions = await this.getUserPermissions(user.id);

      const newAccessToken = await this.generateAccessToken(user, permissions);
      const newRefreshToken = await this.generateRefreshToken(user.id);

      // Blacklist old refresh token
      await this.redisService.set(
        `blacklist:${refreshToken}`,
        'true',
        this.configService.get<number>('JWT_REFRESH_EXPIRES_IN', 7 * 24 * 60 * 60), // 7 days
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          organizationId: user.organizationId,
          requiresMfa: user.mfaEnabled && !user.mfaVerified,
          mfaEnabled: user.mfaEnabled,
          permissions,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    // In a real implementation, you might want to blacklist the current access token
    // For now, we'll just update the user's last logout time
    await this.userRepository.update(userId, {
      lastLogoutAt: new Date(),
    });
  }

  async setupMfa(userId: string, mfaSetupDto: MfaSetupDto): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (mfaSetupDto.type === MfaType.TOTP) {
      // Generate TOTP secret
      const secret = speakeasy.generateSecret({
        name: `${user.email} (${this.configService.get<string>('APP_NAME', 'CRM SaaS')})`,
        issuer: this.configService.get<string>('APP_NAME', 'CRM SaaS'),
      });

      // Generate QR code
      const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

      // Store secret temporarily (encrypted)
      const encryptedSecret = this.encryptSecret(secret.base32);
      await this.redisService.set(
        `mfa_setup:${userId}`,
        encryptedSecret,
        10 * 60, // 10 minutes
      );

      return {
        secret: secret.base32,
        qrCodeUrl,
        backupCodes: this.generateBackupCodes(),
      };
    } else if (mfaSetupDto.type === MfaType.SMS) {
      if (!mfaSetupDto.phone) {
        throw new BadRequestException('Phone number is required for SMS MFA');
      }

      // Generate SMS code
      const smsCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store code temporarily
      await this.redisService.set(
        `mfa_sms:${userId}`,
        smsCode,
        5 * 60, // 5 minutes
      );

      // Send SMS (implement SMS service)
      // await this.smsService.send(mfaSetupDto.phone, `Your verification code is: ${smsCode}`);

      return {
        message: 'SMS verification code sent',
        phone: mfaSetupDto.phone,
      };
    }

    throw new BadRequestException('Invalid MFA type');
  }

  async verifyMfa(userId: string, code: string): Promise<AuthResponse> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['organization'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get stored MFA setup data
    const storedData = await this.redisService.get(`mfa_setup:${userId}`);
    
    if (storedData) {
      // Verify TOTP code
      const secret = this.decryptSecret(storedData);
      const verified = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: code,
        window: 2, // Allow 2 time steps tolerance
      });

      if (verified) {
        // Enable MFA for user
        await this.userRepository.update(userId, {
          mfaEnabled: true,
          mfaVerified: true,
          mfaSecret: this.encryptSecret(secret),
        });

        // Clear temporary data
        await this.redisService.del(`mfa_setup:${userId}`);

        const permissions = await this.getUserPermissions(user.id);
        const accessToken = await this.generateAccessToken(user, permissions);
        const refreshToken = await this.generateRefreshToken(user.id);

        return {
          accessToken,
          refreshToken,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            organizationId: user.organizationId,
            requiresMfa: false,
            mfaEnabled: true,
            permissions,
          },
        };
      }
    }

    throw new UnauthorizedException('Invalid MFA code');
  }

  async disableMfa(userId: string): Promise<void> {
    await this.userRepository.update(userId, {
      mfaEnabled: false,
      mfaVerified: false,
      mfaSecret: null,
    });
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(changePasswordDto.newPassword, 12);

    // Update password
    await this.userRepository.update(userId, {
      password: hashedNewPassword,
      passwordChangedAt: new Date(),
    });
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists or not
      return;
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.userRepository.update(user.id, {
      passwordResetToken: resetToken,
      passwordResetExpires: resetTokenExpires,
    });

    // Send reset email
    await this.emailService.sendPasswordReset(user.email, resetToken);
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<void> {
    const { token, newPassword } = resetPasswordDto;

    const user = await this.userRepository.findOne({
      where: {
        passwordResetToken: token,
        passwordResetExpires: new Date(),
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password and clear reset token
    await this.userRepository.update(user.id, {
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpires: null,
      passwordChangedAt: new Date(),
    });
  }

  async verifyEmail(token: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: {
        emailVerificationToken: token,
        emailVerificationExpires: new Date(),
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    await this.userRepository.update(user.id, {
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    });
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user || user.emailVerified) {
      return;
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await this.userRepository.update(user.id, {
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    // Send verification email
    await this.emailService.sendEmailVerification(email, verificationToken);
  }

  private async generateAccessToken(user: User, permissions: string[]): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      permissions,
      mfaEnabled: user.mfaEnabled,
      mfaVerified: user.mfaVerified,
    };

    return this.jwtService.signAsync(payload);
  }

  private async generateRefreshToken(userId: string): Promise<string> {
    const payload = {
      sub: userId,
      type: 'refresh',
    };

    return this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
    });
  }

  private async getUserPermissions(userId: string): Promise<string[]> {
    const userRoles = await this.userRoleRepository.find({
      where: { userId },
      relations: ['role', 'role.rolePermissions', 'role.rolePermissions.permission'],
    });

    const permissions = new Set<string>();
    
    for (const userRole of userRoles) {
      for (const rolePermission of userRole.role.rolePermissions) {
        const permission = rolePermission.permission;
        permissions.add(`${permission.resource.name}:${permission.scope.name}`);
      }
    }

    return Array.from(permissions);
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private encryptSecret(secret: string): string {
    // In production, use a proper encryption library
    return Buffer.from(secret).toString('base64');
  }

  private decryptSecret(encryptedSecret: string): string {
    // In production, use a proper encryption library
    return Buffer.from(encryptedSecret, 'base64').toString();
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      codes.push(Math.random().toString(36).substring(2, 8).toUpperCase());
    }
    return codes;
  }
} 