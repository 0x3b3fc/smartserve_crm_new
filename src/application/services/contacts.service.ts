import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions } from 'typeorm';
import { Contact, ContactStatus, ContactSource } from '../../domain/entities/contact.entity';
import { CreateContactDto } from '../dto/contact/create-contact.dto';
import { UpdateContactDto } from '../dto/contact/update-contact.dto';

export interface ContactFilters {
  status?: ContactStatus;
  source?: ContactSource;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ContactsService {
  constructor(
    @InjectRepository(Contact)
    private contactRepository: Repository<Contact>,
  ) {}

  async create(createContactDto: CreateContactDto, tenantId: string, userId: string): Promise<Contact> {
    // Check if contact with same email already exists in the tenant
    if (createContactDto.email) {
      const existingContact = await this.contactRepository.findOne({
        where: { email: createContactDto.email, tenant_id: tenantId },
      });

      if (existingContact) {
        throw new ConflictException('Contact with this email already exists');
      }
    }

    const contact = this.contactRepository.create({
      ...createContactDto,
      tenant_id: tenantId,
      created_by: userId,
    });

    return this.contactRepository.save(contact);
  }

  async findAll(tenantId: string, filters: ContactFilters = {}): Promise<{ contacts: Contact[]; total: number }> {
    const { status, source, search, page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.contactRepository
      .createQueryBuilder('contact')
      .where('contact.tenant_id = :tenantId', { tenantId })
      .leftJoinAndSelect('contact.createdBy', 'createdBy')
      .orderBy('contact.createdAt', 'DESC');

    if (status) {
      queryBuilder.andWhere('contact.status = :status', { status });
    }

    if (source) {
      queryBuilder.andWhere('contact.source = :source', { source });
    }

    if (search) {
      queryBuilder.andWhere(
        '(contact.firstName ILIKE :search OR contact.lastName ILIKE :search OR contact.email ILIKE :search OR contact.company ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [contacts, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { contacts, total };
  }

  async findOne(id: string, tenantId: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({
      where: { id, tenant_id: tenantId },
      relations: ['createdBy', 'tickets', 'campaignAssignments', 'callLogs'],
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async update(id: string, updateContactDto: UpdateContactDto, tenantId: string): Promise<Contact> {
    const contact = await this.findOne(id, tenantId);

    // Check if email is being updated and if it conflicts with existing contact
    if (updateContactDto.email && updateContactDto.email !== contact.email) {
      const existingContact = await this.contactRepository.findOne({
        where: { email: updateContactDto.email, tenant_id: tenantId },
      });

      if (existingContact && existingContact.id !== id) {
        throw new ConflictException('Contact with this email already exists');
      }
    }

    Object.assign(contact, updateContactDto);
    return this.contactRepository.save(contact);
  }

  async remove(id: string, tenantId: string): Promise<void> {
    const contact = await this.findOne(id, tenantId);
    await this.contactRepository.remove(contact);
  }

  async findByEmail(email: string, tenantId: string): Promise<Contact | null> {
    return this.contactRepository.findOne({
      where: { email, tenant_id: tenantId },
    });
  }

  async findByPhone(phone: string, tenantId: string): Promise<Contact | null> {
    return this.contactRepository.findOne({
      where: { phone, tenant_id: tenantId },
    });
  }

  async getContactStats(tenantId: string): Promise<{
    total: number;
    byStatus: Record<ContactStatus, number>;
    bySource: Record<ContactSource, number>;
  }> {
    const total = await this.contactRepository.count({
      where: { tenant_id: tenantId },
    });

    const statusStats = await this.contactRepository
      .createQueryBuilder('contact')
      .select('contact.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('contact.tenant_id = :tenantId', { tenantId })
      .groupBy('contact.status')
      .getRawMany();

    const sourceStats = await this.contactRepository
      .createQueryBuilder('contact')
      .select('contact.source', 'source')
      .addSelect('COUNT(*)', 'count')
      .where('contact.tenant_id = :tenantId', { tenantId })
      .groupBy('contact.source')
      .getRawMany();

    const byStatus = Object.values(ContactStatus).reduce((acc, status) => {
      acc[status] = 0;
      return acc;
    }, {} as Record<ContactStatus, number>);

    const bySource = Object.values(ContactSource).reduce((acc, source) => {
      acc[source] = 0;
      return acc;
    }, {} as Record<ContactSource, number>);

    statusStats.forEach((stat) => {
      byStatus[stat.status] = parseInt(stat.count);
    });

    sourceStats.forEach((stat) => {
      bySource[stat.source] = parseInt(stat.count);
    });

    return { total, byStatus, bySource };
  }
} 