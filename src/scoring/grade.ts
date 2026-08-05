import type { Grade } from '@/core/types';

export interface GradeInfo {
  grade: Grade;
  /** Chave i18n do rotulo — nunca texto pronto. */
  labelKey: string;
  stars: number;
  tone: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
}

export function gradeFor(score: number): GradeInfo {
  if (score >= 90) return { grade: 'A', labelKey: 'grade.excellent', stars: 5, tone: 'excellent' };
  if (score >= 80) return { grade: 'B', labelKey: 'grade.good', stars: 4, tone: 'good' };
  if (score >= 70) return { grade: 'C', labelKey: 'grade.fair', stars: 3, tone: 'fair' };
  if (score >= 55) return { grade: 'D', labelKey: 'grade.poor', stars: 2, tone: 'poor' };
  return { grade: 'F', labelKey: 'grade.critical', stars: 1, tone: 'critical' };
}

/** Barra em blocos: ██████████░░ — usada no cabecalho e na imagem OG. */
export function bar(score: number, width = 12): string {
  const filled = Math.round((Math.max(0, Math.min(100, score)) / 100) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}
