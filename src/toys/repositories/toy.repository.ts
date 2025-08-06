import { Injectable, NotFoundException } from '@nestjs/common';
import { Toy } from '../entities/toy.entity';
import { InjectTenantConnection } from '../../tenancy/common/decorators/tenant-connection.decorator';
import { DataSource, Repository } from 'typeorm';
import { TenantService } from '../../tenancy/common/decorators/tenant-service.decorator';

@TenantService()
export class ToyRepository {
  private repository: Repository<Toy>;

  constructor(
    @InjectTenantConnection() private readonly dataSource: DataSource,
  ) {
    this.repository = this.dataSource.getRepository(Toy);
  }

  async findAll(): Promise<Toy[]> {
    return this.repository.find({
      order: {
        id: 'ASC',
      },
    });
  }

  async findOne(id: number): Promise<Toy> {
    const toy = await this.repository.findOneBy({ id });

    if (!toy) {
      throw new NotFoundException(`Toy with ID ${id} not found`);
    }

    return toy;
  }

  async create(toyData: Partial<Toy>): Promise<Toy> {
    const toy = this.repository.create(toyData);
    return this.repository.save(toy);
  }

  async update(id: number, toyData: Partial<Toy>): Promise<Toy> {
    // First check if toy exists
    await this.findOne(id);

    // Update the entity
    await this.repository.update(id, toyData);

    // Return the updated entity
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    // First check if toy exists
    const toy = await this.findOne(id);

    await this.repository.remove(toy);
  }

  // Toy-specific repository methods

  async findByCategory(category: string): Promise<Toy[]> {
    return this.repository.findBy({ category });
  }

  async findActiveOnly(): Promise<Toy[]> {
    return this.repository.findBy({ isActive: true });
  }

  async countByCategory(): Promise<{ category: string; count: number }[]> {
    return this.repository
      .createQueryBuilder('toy')
      .select('toy.category', 'category')
      .addSelect('COUNT(toy.id)', 'count')
      .groupBy('toy.category')
      .getRawMany();
  }

  async searchByName(name: string): Promise<Toy[]> {
    return this.repository
      .createQueryBuilder('toy')
      .where('toy.name ILIKE :name', { name: `%${name}%` })
      .getMany();
  }

  // Additional useful methods

  async getTotalInventoryValue(): Promise<{ totalValue: string }> {
    const result = await this.repository
      .createQueryBuilder('toy')
      .select('SUM(toy.price * toy.quantity)', 'totalValue')
      .getRawOne();

    return result;
  }

  async getOutOfStockToys(): Promise<Toy[]> {
    return this.repository.findBy({
      quantity: 0,
      isActive: true,
    });
  }

  async getMostExpensiveToy(): Promise<Toy> {
    const toy = await this.repository.find({
      order: {
        price: 'DESC',
      },
      take: 1,
    });

    if (!toy || toy.length === 0) {
      throw new NotFoundException('No toys found');
    }

    return toy[0];
  }

  async updateStock(id: number, quantityChange: number): Promise<Toy> {
    const toy = await this.findOne(id);

    // Calculate new quantity and ensure it's not negative
    const newQuantity = Math.max(0, toy.quantity + quantityChange);

    toy.quantity = newQuantity;
    return this.repository.save(toy);
  }

  async getCategoriesWithToyCount(): Promise<
    { category: string; toyCount: number; avgPrice: string }[]
  > {
    return this.repository
      .createQueryBuilder('toy')
      .select('toy.category', 'category')
      .addSelect('COUNT(toy.id)', 'toyCount')
      .addSelect('ROUND(AVG(toy.price)::numeric, 2)', 'avgPrice')
      .where('toy.category IS NOT NULL')
      .groupBy('toy.category')
      .orderBy('toyCount', 'DESC')
      .getRawMany();
  }
}
