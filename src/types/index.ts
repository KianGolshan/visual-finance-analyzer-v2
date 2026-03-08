export type ExtractionType = 'text' | 'table';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  pageIndex: number;
}

export interface TextExtraction {
  id: string;
  type: 'text';
  boundingBox: BoundingBox;
  content: string;
  createdAt: Date;
}

export interface TableExtraction {
  id: string;
  type: 'table';
  boundingBox: BoundingBox;
  headers: string[];
  rows: string[][];
  rawCaption?: string;
  createdAt: Date;
}

export type Extraction = TextExtraction | TableExtraction;

export interface DocumentState {
  file: File;
  pageCount: number;
  currentPage: number;
  extractions: Extraction[];
}
