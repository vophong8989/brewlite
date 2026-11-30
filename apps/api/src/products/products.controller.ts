import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ParseUuidValidationPipe } from '../common/pipes/parse-uuid-validation.pipe';
import {
  ProductDetailResponseDto,
  ProductSummaryResponseDto,
} from './dto/product-response.dto';
import { ProductsService } from './products.service';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách đồ uống trên menu (FR-01)' })
  @ApiOkResponse({ type: [ProductSummaryResponseDto] })
  findAll(): Promise<ProductSummaryResponseDto[]> {
    return this.productsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Lấy chi tiết sản phẩm kèm size và topping (FR-03)',
  })
  @ApiOkResponse({ type: ProductDetailResponseDto })
  @ApiBadRequestResponse({
    description: 'ID không đúng định dạng UUID (VALIDATION_ERROR)',
  })
  @ApiNotFoundResponse({
    description: 'Không tìm thấy sản phẩm (PRODUCT_NOT_FOUND)',
  })
  findOne(
    @Param('id', ParseUuidValidationPipe) id: string,
  ): Promise<ProductDetailResponseDto> {
    return this.productsService.findOne(id);
  }
}
