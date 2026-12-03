/** Published figures in original reporting currencies. These are historical disclosures,
 * not interchangeable liabilities or simulated bank loans. Missing data means unknown.
 */
export interface ReportedDebt {
  amount: number;
  currency: 'EUR' | 'GBP';
  asOf: string;
  scope: string;
  source: string;
}
export const REPORTED_DEBT: Readonly<Partial<Record<string, readonly ReportedDebt[]>>> = {
  'eng-manutd': [{ amount: 689_000_000, currency: 'GBP', asOf: '2026-06-30', scope: 'Total borrowings (gross; excludes transfer payables)', source: 'https://www.sec.gov/Archives/edgar/data/1549107/000110465926110384/manu-20260630x20f.htm' }],
  'eng-tottenham': [{ amount: 831_200_000, currency: 'GBP', asOf: '2025-06-30', scope: 'Reported net debt', source: 'https://www.tottenhamhotspur.com/news/1018039/financial-results-year-ended-30-june-2025' }],
  'esp-barcelona': [{ amount: 606_638_000, currency: 'EUR', asOf: '2026-06-30', scope: 'LaLiga net debt (excludes Espai Barça financing)', source: 'https://www.fcbarcelona.com/fcbarcelona/document/2026/10/15/39e277df-1bf8-4361-bcb7-942e566cb3aa/Annual-accounts-and-auditing_ENG.pdf#page=97' }],
  'esp-realmadrid': [
    { amount: 8_700_000, currency: 'EUR', asOf: '2026-06-30', scope: 'Net debt excluding stadium renovation', source: 'https://www.realmadrid.com/en-US/news/club/latest-news/el-real-madrid-cierra-la-temporada-2025-2026-con-los-mayores-ingresos-y-el-mayor-ebitda-de-su-historia-28-07-2026' },
    { amount: 1_108_400_000, currency: 'EUR', asOf: '2026-06-30', scope: 'Stadium renovation loan disbursed (separate measure)', source: 'https://www.realmadrid.com/en-US/news/club/latest-news/el-real-madrid-cierra-la-temporada-2025-2026-con-los-mayores-ingresos-y-el-mayor-ebitda-de-su-historia-28-07-2026' },
  ],
  'ita-juventus': [{ amount: 331_140_000, currency: 'EUR', asOf: '2026-06-30', scope: 'Reported net financial debt', source: 'https://www.juventus.com/images/image/private/fl_attachment/dev/v1uzazvfirwdaopg6zvw.pdf#page=178' }],
};
export function reportedDebtFor(clubId: string, source: string) {
  return source === 'real' ? REPORTED_DEBT[clubId] : undefined;
}
