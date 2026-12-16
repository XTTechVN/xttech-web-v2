import type { ProductionSheet } from './project';

export interface TechnicalSheetShareLink {
  url: string;
  expiresAt: string;
}

export interface PublicTechnicalSheetFloor {
  id: number;
  name: string;
}

export interface PublicTechnicalSheetsView {
  projectName: string | null;
  projectCode: string | null;
  customerName: string | null;
  expiresAt: string;
  floors: PublicTechnicalSheetFloor[];
  sheets: ProductionSheet[];
}
