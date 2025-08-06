import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ContactsService } from '../services/contacts.service';
import { CreateContactDto } from '../dto/contact/create-contact.dto';
import { UpdateContactDto } from '../dto/contact/update-contact.dto';
import { Contact, ContactStatus, ContactSource } from '../../domain/entities/contact.entity';
import { RbacGuard } from '../../infrastructure/guards/rbac.guard';
import { Rbac } from '../../infrastructure/decorators/rbac.decorator';

@ApiTags('Contacts')
@Controller('contacts')
@UseGuards(RbacGuard)
@ApiBearerAuth()
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  @Rbac('contact', 'create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new contact' })
  @ApiResponse({
    status: 201,
    description: 'Contact created successfully',
    type: Contact,
  })
  @ApiResponse({ status: 409, description: 'Contact with this email already exists' })
  async create(
    @Body() createContactDto: CreateContactDto,
    @Request() req: any,
  ): Promise<Contact> {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.contactsService.create(createContactDto, tenantId, userId);
  }

  @Get()
  @Rbac('contact', 'list')
  @ApiOperation({ summary: 'Get all contacts with optional filters' })
  @ApiQuery({ name: 'status', enum: ContactStatus, required: false })
  @ApiQuery({ name: 'source', enum: ContactSource, required: false })
  @ApiQuery({ name: 'search', required: false, description: 'Search in name, email, company' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiResponse({
    status: 200,
    description: 'Contacts retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        contacts: {
          type: 'array',
          items: { $ref: '#/components/schemas/Contact' },
        },
        total: { type: 'number' },
      },
    },
  })
  async findAll(
    @Query('status') status?: ContactStatus,
    @Query('source') source?: ContactSource,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Request() req?: any,
  ): Promise<{ contacts: Contact[]; total: number }> {
    const tenantId = req.user.tenant_id;
    const filters = { status, source, search, page, limit };
    return this.contactsService.findAll(tenantId, filters);
  }

  @Get('stats')
  @Rbac('contact', 'read')
  @ApiOperation({ summary: 'Get contact statistics' })
  @ApiResponse({
    status: 200,
    description: 'Contact statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number' },
        byStatus: { type: 'object' },
        bySource: { type: 'object' },
      },
    },
  })
  async getStats(@Request() req: any) {
    const tenantId = req.user.tenant_id;
    return this.contactsService.getContactStats(tenantId);
  }

  @Get(':id')
  @Rbac('contact', 'read')
  @ApiOperation({ summary: 'Get a contact by ID' })
  @ApiResponse({
    status: 200,
    description: 'Contact retrieved successfully',
    type: Contact,
  })
  @ApiResponse({ status: 404, description: 'Contact not found' })
  async findOne(@Param('id') id: string, @Request() req: any): Promise<Contact> {
    const tenantId = req.user.tenant_id;
    return this.contactsService.findOne(id, tenantId);
  }

  @Patch(':id')
  @Rbac('contact', 'update')
  @ApiOperation({ summary: 'Update a contact' })
  @ApiResponse({
    status: 200,
    description: 'Contact updated successfully',
    type: Contact,
  })
  @ApiResponse({ status: 404, description: 'Contact not found' })
  @ApiResponse({ status: 409, description: 'Contact with this email already exists' })
  async update(
    @Param('id') id: string,
    @Body() updateContactDto: UpdateContactDto,
    @Request() req: any,
  ): Promise<Contact> {
    const tenantId = req.user.tenant_id;
    return this.contactsService.update(id, updateContactDto, tenantId);
  }

  @Delete(':id')
  @Rbac('contact', 'delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a contact' })
  @ApiResponse({ status: 204, description: 'Contact deleted successfully' })
  @ApiResponse({ status: 404, description: 'Contact not found' })
  async remove(@Param('id') id: string, @Request() req: any): Promise<void> {
    const tenantId = req.user.tenant_id;
    return this.contactsService.remove(id, tenantId);
  }
} 