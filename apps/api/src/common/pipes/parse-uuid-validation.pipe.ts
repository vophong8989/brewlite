import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ParseUuidValidationPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!value || !UUID_REGEX.test(value)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'ID sản phẩm không đúng định dạng UUID',
        code: 'VALIDATION_ERROR',
      });
    }
    return value.toLowerCase();
  }
}
