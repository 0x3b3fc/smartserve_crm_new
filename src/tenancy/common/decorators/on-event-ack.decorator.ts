import { OnEvent } from '@nestjs/event-emitter';
import { OnEventOptions } from '@nestjs/event-emitter/dist/interfaces';
import { EventEmitterContext } from '../../providers/context-event-emitter.provider';

export function OnEventAck(
  events: string | string[],
  options?: OnEventOptions,
): MethodDecorator {
  return (target, propertyKey, descriptor: PropertyDescriptor) => {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      try {
        // Check if the first argument is an EventEmitterContext object
        // and extract the payload if it is
        if (
          args.length > 0 &&
          args[0]?.constructor?.name === EventEmitterContext.className
        ) {
          const context = args[0] as EventEmitterContext;
          // Replace the EventEmitterContext with its payload for backward compatibility
          args[0] = context.payload;
        }

        const data = await originalMethod.apply(this, args);

        return data ?? true; // Acknowledge the event
      } catch (err) {
        console.error(
          `@OnEventAck caught an error in "${propertyKey.toString()}"`,
          err,
        );

        return; // NoAck
      }
    };

    const eventArray = Array.isArray(events) ? events : [events];

    for (const event of eventArray) {
      OnEvent(event, options)(target, propertyKey, descriptor);
    }

    return descriptor;
  };
}
