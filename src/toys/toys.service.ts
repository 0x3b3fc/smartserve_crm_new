import { Injectable } from '@nestjs/common';
import { CreateToyDto } from './dto/create-toy.dto';
import { UpdateToyDto } from './dto/update-toy.dto';
import { Toy } from './entities/toy.entity';
import { ToyRepository } from './repositories/toy.repository';
import { ToysCacheService } from './toys-cache.service';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { ContextualEventEmitterService, ICorporateRequest, InjectCurrentCorporate } from '../tenancy';

@Injectable()
export class ToysService {
  constructor(
    private readonly toyRepository: ToyRepository,
    private readonly toysCacheService: ToysCacheService,
    @InjectCurrentCorporate() private readonly corporate: ICorporateRequest,
    private readonly eventEmitter: ContextualEventEmitterService,
  ) {}

  async create(createToyDto: CreateToyDto): Promise<Toy> {
    const toy = await this.toyRepository.create(createToyDto);
    // Cache the newly created toy
    await this.toysCacheService.cacheToy(toy);


    this.eventEmitter.emit('toys.created', toy);

    // Invalidate category cache if applicable
    if (toy.category) {
      await this.toysCacheService.invalidateCategoryCache(toy.category);
    }

    return toy;
  }

  async findAll(): Promise<Toy[]> {
    return this.toyRepository.findAll();
  }

  async findOne(id: number): Promise<Toy> {
    // Try to get from cache first
    const cachedToy = await this.toysCacheService.getCachedToy(id);
    if (cachedToy) {
      return cachedToy;
    }

    // If not in cache, get from database
    const toy = await this.toyRepository.findOne(id);

    // Cache for future requests
    await this.toysCacheService.cacheToy(toy);

    return toy;
  }

  async update(id: number, updateToyDto: UpdateToyDto): Promise<Toy> {
    const toy = await this.toyRepository.update(id, updateToyDto);

    // Update cache
    await this.toysCacheService.cacheToy(toy);

    // Invalidate category cache if applicable
    if (toy.category) {
      await this.toysCacheService.invalidateCategoryCache(toy.category);
    }

    return toy;
  }

  async remove(id: number): Promise<void> {
    const toy = await this.toyRepository.findOne(id);
    await this.toyRepository.remove(id);

    // Invalidate toy cache
    await this.toysCacheService.invalidateToyCache(id);

    // Invalidate category cache
    if (toy.category) {
      await this.toysCacheService.invalidateCategoryCache(toy.category);
    }
  }

  // Additional methods using repository-specific functionality
  async findByCategory(category: string): Promise<Toy[]> {
    // Try to get from cache first
    const cachedToys =
      await this.toysCacheService.getCachedToysByCategory(category);
    if (cachedToys) {
      return cachedToys;
    }

    // If not in cache, get from database
    const toys = await this.toyRepository.findByCategory(category);

    // Cache for future requests
    await this.toysCacheService.cacheToysByCategory(category, toys);

    return toys;
  }

  async findActiveOnly(): Promise<Toy[]> {
    return this.toyRepository.findActiveOnly();
  }

  async countByCategory(): Promise<{ category: string; count: number }[]> {
    return this.toyRepository.countByCategory();
  }

  async searchByName(name: string): Promise<Toy[]> {
    return this.toyRepository.searchByName(name);
  }

  async getTotalInventoryValue(): Promise<{ totalValue: string }> {
    // Try to get from cache first
    const cachedStats = await this.toysCacheService.getCachedInventoryStats();
    if (cachedStats) {
      return cachedStats;
    }

    // If not in cache, calculate from database
    const stats = await this.toyRepository.getTotalInventoryValue();

    // Cache for future requests
    await this.toysCacheService.cacheInventoryStats(stats);

    return stats;
  }

  async getOutOfStockToys(): Promise<Toy[]> {
    return this.toyRepository.getOutOfStockToys();
  }

  async getMostExpensiveToy(): Promise<Toy> {
    return this.toyRepository.getMostExpensiveToy();
  }

  async updateStock(id: number, quantityChange: number): Promise<Toy> {
    const toy = await this.toyRepository.updateStock(id, quantityChange);

    // Update cache with new stock level
    await this.toysCacheService.cacheToy(toy);

    // Inventory stats need to be recalculated
    await this.toysCacheService.invalidateCategoryCache(toy.category);

    return toy;
  }

  async getCategoriesWithToyCount(): Promise<
    { category: string; toyCount: number; avgPrice: string }[]
  > {
    return this.toyRepository.getCategoriesWithToyCount();
  }


  @OnEvent('toys.created')
  handleToyCreatedEvent(toy: Toy) {
    // Handle the event, e.g., log it or perform additional actions
    console.log(`New toy created: `, toy, this.corporate);
  }

}
