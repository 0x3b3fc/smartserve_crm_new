import { ExecutionContext, Injectable } from '@nestjs/common';
import { I18nResolver } from 'nestjs-i18n';

@Injectable()
export class XLanguageHeaderResolver implements I18nResolver {
  resolve(context: ExecutionContext): string | string[] | undefined {
    const req = context.switchToHttp().getRequest();
    const lang = req.headers['x-language'];
    return lang;
  }
}