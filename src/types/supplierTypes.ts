// src/types/supplierTypes.ts
export interface Supplier {
  $id?: string;
  supplierId: number;
  supplierCode: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  termsInDays: number;
  pendingAmount: number;
  defaultPayment: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  companyId: number;
}

export interface SupplierResponse {
  $id: string;
  $values: Supplier[];
}

export interface CreateSupplierDto {
  supplierId: number;
  supplierCode: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  termsInDays: number;
  defaultPayment: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  companyId: number;
}

export interface UpdateSupplierDto extends Partial<CreateSupplierDto> {
  supplierId: number;
}

export interface SupplierSearchParams {
  search?: string;
  isActive?: boolean;
  companyId?: number;
}

// Payment related types
export interface Payment {
  $id?: string;
  paymentId: number;
  supplierId: number;
  supplierName: string | null;
  purchaseOrderId: number;
  paymentDate: string;
  amountPaid: number;
  paymentMethod: string;
  transactionRef: string;
  paymentStatus: string;
  remarks: string;
  createdAt: string | null;
  updatedAt: string | null;
  companyId: number;
}

export interface CreatePaymentDto {
  paymentId: number;
  supplierId: number;
  supplierName: string;
  paymentDate: string;
  amountPaid: number;
  paymentMethod: string;
  transactionRef: string;
  remarks: string;
  createdAt: string;
  updatedAt: string;
  companyId: number;
}

export interface SupplierPaymentSummary {
  $id: string;
  supplierId: number;
  supplierName: string;
  totalPurchaseOrderAmount: number;
  totalPaidAmount: number;
  pendingAmount: number;
  payments: {
    $id: string;
    $values: Payment[];
  };
}

export interface PaymentResponse {
  $id: string;
  $values: Payment[];
}
