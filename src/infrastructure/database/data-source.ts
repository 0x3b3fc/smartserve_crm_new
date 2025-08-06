import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';

// Import all entities
import { User } from '../../domain/entities/user.entity';
import { Role } from '../../domain/entities/role.entity';
import { Resource } from '../../domain/entities/resource.entity';
import { Scope } from '../../domain/entities/scope.entity';
import { ResourceScope } from '../../domain/entities/resource-scope.entity';
import { Permission } from '../../domain/entities/permission.entity';
import { UserRole } from '../../domain/entities/user-role.entity';
import { Contact } from '../../domain/entities/contact.entity';
import { Ticket } from '../../domain/entities/ticket.entity';
import { Campaign } from '../../domain/entities/campaign.entity';
import { CampaignAssignment } from '../../domain/entities/campaign-assignment.entity';
import { CallLog } from '../../domain/entities/call-log.entity';

export const createDataSource = (configService: ConfigService): DataSource => {
  return new DataSource({
    type: 'postgres',
    host: configService.get('POSTGRES_HOST'),
    port: configService.get('POSTGRES_PORT'),
    username: configService.get('POSTGRES_USER'),
    password: configService.get('POSTGRES_PASSWORD'),
    database: configService.get('POSTGRES_DATABASE'),
    entities: [
      User,
      Role,
      Resource,
      Scope,
      ResourceScope,
      Permission,
      UserRole,
      Contact,
      Ticket,
      Campaign,
      CampaignAssignment,
      CallLog,
    ],
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    synchronize: configService.get('NODE_ENV') === 'development',
    logging: configService.get('NODE_ENV') === 'development',
    ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
  });
}; 