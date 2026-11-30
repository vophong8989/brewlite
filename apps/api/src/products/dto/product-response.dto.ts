import { ApiProperty } from '@nestjs/swagger';

export class ProductSizeResponseDto {
  @ApiProperty({ enum: ['S', 'M', 'L'], example: 'M' })
  code: string;

  @ApiProperty({ example: 5000 })
  extraPrice: number;
}

export class ProductToppingResponseDto {
  @ApiProperty({ example: '0d680c3d-e957-4c5b-b789-24fb43edbd5e' })
  id: string;

  @ApiProperty({ example: 'Trân châu đen' })
  name: string;

  @ApiProperty({ example: 5000 })
  price: number;
}

export class ProductSummaryResponseDto {
  @ApiProperty({ example: '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640' })
  id: string;

  @ApiProperty({ example: 'Cà phê sữa đá' })
  name: string;

  @ApiProperty({ example: 'Cà phê pha phin cùng sữa đặc' })
  description: string;

  @ApiProperty({ example: 29000 })
  basePrice: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '/images/menu/ca-phe-sua-da.svg',
  })
  imageUrl: string | null;

  @ApiProperty({ example: 'coffee' })
  category: string;

  @ApiProperty({ example: true })
  available: boolean;
}

export class ProductDetailResponseDto extends ProductSummaryResponseDto {
  @ApiProperty({ type: [ProductSizeResponseDto] })
  sizes: ProductSizeResponseDto[];

  @ApiProperty({ type: [ProductToppingResponseDto] })
  toppings: ProductToppingResponseDto[];
}
