import type { OwnershipKind } from '../../engine/ownership';

export interface ReportedOwnership {
  kind: OwnershipKind;
  description: string;
  source: string;
}
/** Historical starting-world classifications; gameplay kind is a simplified
 * mapping, not a representation of shareholder percentages or owner wealth. */
export const REPORTED_OWNERSHIP: Readonly<Partial<Record<string, ReportedOwnership>>> = {
  'esp-realmadrid': { kind: 'member', description: 'Member-owned association', source: 'https://www.realmadrid.com/en-US/news/club/latest-news/el-real-madrid-cierra-la-temporada-2025-2026-con-los-mayores-ingresos-y-el-mayor-ebitda-de-su-historia-28-07-2026' },
  'esp-barcelona': { kind: 'member', description: 'Member-owned association', source: 'https://www.fcbarcelona.com/en/news/4320268/86-approval-among-members-of-the-board-of-directors' },
  'esp-athletic': { kind: 'member', description: 'Member-owned association', source: 'https://www.athletic-club.eus/en/news/2022/06/17/explained-athletic-club-elections/' },
  'ger-bayern': { kind: 'memberControlled', description: 'Member association controls the football company; minority corporate shareholders', source: 'https://fcbayern.com/en/news/2025/11/fc-bayern-munchen-ev-vice-presidents-reports-at-the-agm' },
  'eng-liverpool': { kind: 'investment', description: 'Fenway Sports Group-controlled company', source: 'https://www.liverpoolfc.com/corporate/directors' },
  'eng-arsenal': { kind: 'private', description: 'Kroenke-controlled company', source: 'https://www.arsenal.com/the-arsenal-board' },
  'ita-inter': { kind: 'investment', description: 'Oaktree-managed ownership', source: 'https://www.inter.it/en/news/statement-new-ownership-05-27-2024' },
  'eng-mancity': { kind: 'investment', description: "City Football Group; majority owner Newton Investment and Development LLC, owned by Sheikh Mansour; Silver Lake minority investor", source: "https://www.cityfootballgroup.com/company/ownership?comp-lzp9ky2r_page=2" },
  'eng-manutd': { kind: 'public', description: "Listed company with Glazer family voting control and INEOS minority voting interest", source: "https://ir.manutd.com/investor-faqs.aspx" },
  'eng-newcastle': { kind: 'sovereign', description: "Investment group led by Saudi Public Investment Fund alongside RB Sports & Media", source: "https://www.newcastleunited.com/en/corporate-information" },
  'ger-dortmund': { kind: 'memberControlled', description: "Listed partnership; management general partner wholly owned by the member association", source: "https://report.bvb.de/annual-report/2024-2025/group-management-report/general-information-about-the-company/management-and-control.html" },
  'ita-juventus': { kind: 'public', description: "Listed football company controlled by Exor", source: "https://www.borsaitaliana.it/borsa/azioni/profilo-societa-dettaglio.html?isin=IT0005572778&lang=en&mic=MTAA" },
  'esp-osasuna': { kind: 'member', description: "Member-owned sporting association", source: "https://www.osasuna.es/estatutos-sociales" },
};
export function reportedOwnershipFor(clubId: string, source: string) {
  return source === 'real' ? REPORTED_OWNERSHIP[clubId] : undefined;
}
