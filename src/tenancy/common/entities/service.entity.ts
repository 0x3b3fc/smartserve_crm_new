import { Column, Entity, PrimaryColumn } from 'typeorm';
import { DatabaseType } from '../interfaces/Corporate-request.interface';

/**
 * Entity representing a service in the system
 * This table tracks all services and their database requirements
 */
@Entity('services')
export class ServiceEntity {
  /**
   * Unique name of the service
   */
  @PrimaryColumn({ type: 'varchar', length: 100 })
  name: string;

  /**
   * List of database types required by this service
   */
  @Column({ type: 'json' })
  requiredDatabases: DatabaseType[];

  /**
   * Additional metadata about the service
   */
  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;
}
