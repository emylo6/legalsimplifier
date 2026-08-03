import type { PersonaConfig } from "@/lib/personas";
import { StructuredOutputSchema, type StructuredOutput } from "./schema";

// Demo mock (MOCK_LLM=1 in .env): returns a canned, schema-valid "Gemini" output for the
// sample tenancy agreement (lib/sampleDocument.ts) without any API key or network call.
// Content is persona- and language-aware so every UI path works in a live demo.

export function isMockLlmEnabled(): boolean {
  return process.env.MOCK_LLM === "1";
}

// Simulated model latency so the staged loading UI (and Cancel) is visible in the demo.
const MOCK_DRAFT_DELAY_MS = 1400;
const MOCK_SELF_CHECK_DELAY_MS = 600;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type Persona = PersonaConfig["persona"];

interface MockContent {
  in_short: string;
  simplified_text: string;
  glossary: { term: string; plain_explanation: string }[];
  key_dates: { date: string; description: string }[];
  key_risks: { issue: string; rating: "low" | "medium" | "high"; exposure_hkd: string }[];
  procedure_timeline: { step: string; expected_duration: string; estimated_cost_hkd: string }[];
  disclaimer: string;
}

const SOURCE_REFERENCES = ["cl. 1", "cl. 2", "cl. 3", "cl. 4", "cl. 5"];

const EN_CONFIDENCE_FLAGS = [
  'cl. 4 permits the Landlord to forfeit the Deposit "in whole or in part" — the source does not specify how the amount retained would be determined.',
];

const ZH_CONFIDENCE_FLAGS = [
  "第4條容許業主「全部或部分」沒收按金，但原文並未說明沒收金額如何釐定。",
];

const EN_KEY_DATES: MockContent["key_dates"] = [
  { date: "1 September 2026", description: "Tenancy term begins (cl. 1)." },
  { date: "1st of each month", description: "Rent of HKD 28,000 due in advance (cl. 1)." },
  { date: "31 August 2027", description: "End of the first 12 months — earliest date an early-termination notice can take effect (cl. 4)." },
  { date: "31 August 2028", description: "Tenancy term expires (cl. 1)." },
];

const EN_PROCEDURE_TIMELINE: MockContent["procedure_timeline"] = [
  { step: "Sign the agreement and pay the deposit (cl. 1)", expected_duration: "On signing", estimated_cost_hkd: "84,000" },
  { step: "Pay rent on or before the 1st of each month (cl. 1)", expected_duration: "Monthly through the term", estimated_cost_hkd: "28,000 per month" },
  { step: "To end the tenancy early, serve not less than two months' written notice (cl. 4)", expected_duration: "2 months' notice, effective only after the first 12 months", estimated_cost_hkd: "0" },
  { step: "If served a written breach notice, remedy the breach (cl. 4)", expected_duration: "14 days", estimated_cost_hkd: "Depends on the breach" },
];

const ZH_KEY_DATES: MockContent["key_dates"] = [
  { date: "2026年9月1日", description: "租期開始（第1條）。" },
  { date: "每月1日", description: "須預繳月租 28,000 港元（第1條）。" },
  { date: "2027年8月31日", description: "首十二個月結束——提前終止通知最早可生效的日期（第4條）。" },
  { date: "2028年8月31日", description: "租期屆滿（第1條）。" },
];

const ZH_PROCEDURE_TIMELINE: MockContent["procedure_timeline"] = [
  { step: "簽署協議並支付按金（第1條）", expected_duration: "簽署時", estimated_cost_hkd: "84,000" },
  { step: "每月1日或之前繳交租金（第1條）", expected_duration: "租期內每月", estimated_cost_hkd: "每月 28,000" },
  { step: "如欲提前退租，須發出不少於兩個月的書面通知（第4條）", expected_duration: "兩個月通知期，首十二個月後方可生效", estimated_cost_hkd: "0" },
  { step: "如收到書面違約通知，須糾正有關違約（第4條）", expected_duration: "14天", estimated_cost_hkd: "視乎違約情況" },
];

const EN_CONTENT: Record<Persona, MockContent> = {
  general_public: {
    in_short:
      "This is a two-year tenancy for a flat in Tsim Sha Tsui at HKD 28,000 a month, and you cannot end it during the first year.",
    simplified_text: `What this means for you

You are renting Flat B on the 12th floor of Harbour View Gardens for two years (see cl. 1). The rent is HKD 28,000 a month, paid by the 1st. Rates, government rent, and management fees are extra. You also pay a deposit of HKD 84,000 — three months of rent. Think of the deposit like a library card guarantee: follow the rules and you get it back at the end.

The flat is only for living in (see cl. 2). You cannot run a business from it. You also cannot rent it out to someone else without the Landlord's written permission.

If you, your family, or your guests cause damage or break the agreement, you pay for the loss this causes (see cl. 3). This does not apply where the Landlord or its agents were at fault.

What you might need to do

Either side can end the tenancy early with two months' written notice (see cl. 4). No notice can take effect in the first twelve months. If rent is more than 15 days late, or a breach is not fixed within 14 days of a written notice, the Landlord can take the flat back and keep some or all of the deposit.`,
    glossary: [
      { term: "Deposit", plain_explanation: "Money (HKD 84,000 here) held by the Landlord as security. It is returned at the end if you have kept to the agreement." },
      { term: "Indemnify", plain_explanation: "To promise to cover someone's losses. Here, you cover the Landlord's losses caused by your breach or by damage you, your family, or guests cause (cl. 3)." },
      { term: "Sublet", plain_explanation: "Renting the flat (or part of it) out to another person. Not allowed without the Landlord's written consent (cl. 2)." },
      { term: "Material breach", plain_explanation: "A serious failure to keep to the agreement — serious enough to let the other side end it (cl. 4)." },
      { term: "Forfeit", plain_explanation: "To lose something as a penalty. The Landlord may keep some or all of your deposit if you break the agreement (cl. 4)." },
    ],
    key_dates: EN_KEY_DATES,
    key_risks: [
      { issue: "Deposit can be forfeited in whole or in part on breach (cl. 4)", rating: "medium", exposure_hkd: "Up to 84,000" },
      { issue: "You cover losses caused by you, your family, or guests (cl. 3)", rating: "medium", exposure_hkd: "Not capped — depends on the damage" },
      { issue: "Landlord may re-enter if rent is over 15 days late or a breach is not fixed in 14 days (cl. 4)", rating: "high", exposure_hkd: "Loss of the flat plus outstanding rent and costs" },
    ],
    procedure_timeline: EN_PROCEDURE_TIMELINE,
    disclaimer:
      "This is a plain-language summary, not legal advice. If this affects you personally, please speak to a solicitor or a free legal advice service such as the Duty Lawyer Service.",
  },
  business_executive: {
    in_short:
      "Two-year residential lease at HKD 28,000/month with a HKD 84,000 deposit at forfeiture risk; twelve-month lock-in, then a two-month break clause.",
    simplified_text: `Executive summary

- Two-year lease of a Tsim Sha Tsui residential unit, 1 Sep 2026 to 31 Aug 2028, at HKD 28,000/month excluding rates, government rent, and management fees (cl. 1).
- Cash at risk: HKD 84,000 deposit (3 months' rent), forfeitable in whole or in part on breach (cl. 1, cl. 4).
- The indemnity is uncapped and extends to acts of family members, guests, and invitees (cl. 3) — route to Legal before signing.
- No exit in the first 12 months; thereafter either party may terminate on two months' written notice (cl. 4).

Commercial implications

Minimum committed spend is HKD 336,000 of rent (12 months) plus the deposit before the break clause becomes usable. Rent unpaid for more than 15 days, or a breach unremedied 14 days after written notice, triggers re-entry and deposit forfeiture rights (cl. 4), so the monthly payment date is a hard deadline. The prohibition on subletting and assignment without written consent (cl. 2) removes any flexibility to offload the premises mid-term.

Source cross-references for Legal: definitions and rent (cl. 1), use restrictions (cl. 2), indemnity carve-out for landlord negligence (cl. 3), termination and forfeiture (cl. 4), HK governing law and non-exclusive jurisdiction (cl. 5).`,
    glossary: [
      { term: "Indemnity", plain_explanation: "A contractual promise to make the Landlord whole for losses from the Tenant's breach or from damage caused by the Tenant's household or guests; uncapped here (cl. 3)." },
      { term: "Break clause", plain_explanation: "The right to terminate early on two months' written notice, exercisable only after the first 12 months (cl. 4)." },
      { term: "Forfeiture", plain_explanation: "The Landlord's right to retain some or all of the HKD 84,000 deposit against rent, damages, or reinstatement costs (cl. 4)." },
      { term: "Re-entry", plain_explanation: "The Landlord's right to retake possession and end the lease on serious default, without giving up other remedies (cl. 4)." },
      { term: "Assignment", plain_explanation: "Transferring the lease to another party — prohibited without prior written consent (cl. 2)." },
    ],
    key_dates: EN_KEY_DATES,
    key_risks: [
      { issue: "Uncapped indemnity covering family, guests, and invitees (cl. 3)", rating: "high", exposure_hkd: "Uncapped" },
      { issue: "Deposit forfeiture in whole or in part on breach (cl. 4)", rating: "medium", exposure_hkd: "Up to 84,000" },
      { issue: "Re-entry for rent 15+ days late or breach unremedied after 14-day notice (cl. 4)", rating: "high", exposure_hkd: "Loss of premises plus outstanding rent, damages, reinstatement" },
      { issue: "12-month lock-in before the break clause can take effect (cl. 4)", rating: "low", exposure_hkd: "336,000 minimum rent commitment" },
    ],
    procedure_timeline: EN_PROCEDURE_TIMELINE,
    disclaimer:
      "This summary is for internal business triage only. It does not replace legal advice and should not be relied on for financial decision-making.",
  },
  disputes_client: {
    in_short:
      "This is the signed tenancy agreement that sets the rules between you and the Landlord — including the deadlines and deposit consequences that would matter if a dispute arises.",
    simplified_text: `Where things stand

This document is the tenancy agreement itself, not a court document. It governs the relationship between you and Fortune Harbour Properties Limited for Flat B, Harbour View Gardens, from 1 September 2026 to 31 August 2028 (cl. 1). No dispute step has been taken in this document — it sets out the rules that would apply if one arises.

What just happened

The agreement fixes the rent (HKD 28,000 monthly, cl. 1), the deposit (HKD 84,000, cl. 1), what the flat may be used for (cl. 2), your indemnity to the Landlord (cl. 3), and how the tenancy can end early (cl. 4). Hong Kong law governs it, and the Hong Kong courts have non-exclusive jurisdiction (cl. 5).

What happens next

No hearings or filing deadlines arise from this document. The deadlines that matter are contractual: rent by the 1st of each month, a 15-day window before late rent triggers re-entry rights, a 14-day window to remedy a breach after written notice, and a two-month notice period for early termination that cannot take effect in the first twelve months (cl. 1, cl. 4).

Points to be aware of

If rent is more than 15 days late, or a notified breach is not remedied within 14 days, the Landlord may re-enter, end the tenancy, and forfeit the deposit in whole or in part (cl. 4). The indemnity in cl. 3 is not capped and covers acts of your family members and guests, though it excludes loss caused by the Landlord's own negligence or wilful default. These provisions state each side's position; they do not decide who would succeed in any dispute.`,
    glossary: [
      { term: "Non-exclusive jurisdiction", plain_explanation: "The Hong Kong courts can hear a dispute under this agreement, but proceedings elsewhere are not ruled out (cl. 5)." },
      { term: "Re-entry", plain_explanation: "The Landlord physically retaking the premises and ending the tenancy after serious default (cl. 4)." },
      { term: "Forfeit", plain_explanation: "The Landlord keeping some or all of the deposit towards outstanding rent, damages, or reinstatement costs (cl. 4)." },
      { term: "Indemnify", plain_explanation: "Your obligation to cover the Landlord's losses arising from your breach or from acts of your household or guests (cl. 3)." },
      { term: "Without prejudice", plain_explanation: "A label for settlement discussions that generally cannot be shown to the court. It does not appear in this agreement, but matters if a dispute starts." },
    ],
    key_dates: EN_KEY_DATES,
    key_risks: [
      { issue: "Deposit forfeiture on breach, amount at the Landlord's discretion (cl. 4)", rating: "medium", exposure_hkd: "Up to 84,000" },
      { issue: "Uncapped indemnity including acts of family and guests (cl. 3)", rating: "high", exposure_hkd: "Uncapped" },
      { issue: "Re-entry ends the tenancy while other landlord remedies survive (cl. 4)", rating: "high", exposure_hkd: "Loss of premises plus claimed rent, damages, reinstatement" },
    ],
    procedure_timeline: EN_PROCEDURE_TIMELINE,
    disclaimer:
      "This explanation is provided to help you understand the document. It does not change or add to the legal advice already given by your solicitor, and you should discuss anything in this summary with your legal team before acting on it.",
  },
};

const ZH_CONTENT: Record<Persona, MockContent> = {
  general_public: {
    in_short: "這是一份為期兩年、月租 28,000 港元的尖沙咀住宅租約，首十二個月內不可提前退租。",
    simplified_text: `這對您意味著甚麼

您租用海景花園3座12樓B室，租期兩年（見第1條）。月租 28,000 港元，須於每月1日或之前繳交；差餉、地租及管理費另計。您亦須支付相當於三個月租金的按金 84,000 港元。按金就像借書證的保證金：遵守規則，租約完結時便可取回。

單位只可作住宅用途（見第2條），不可經營業務，未經業主書面同意亦不可轉租他人。

如您、您的家人或訪客造成損毀或違反租約，您須承擔由此引起的損失（見第3條）；但如損失是業主或其代理人的過失所致，則不在此限。

您可能需要做的事

任何一方均可提前兩個月發出書面通知終止租約（見第4條），惟通知不可在首十二個月內生效。如租金逾期超過15天，或收到書面通知後14天內仍未糾正違約，業主可收回單位，並沒收全部或部分按金。`,
    glossary: [
      { term: "按金", plain_explanation: "業主持有的保證金（此處為 84,000 港元）。如您遵守租約，租期完結時可取回。" },
      { term: "彌償", plain_explanation: "承諾承擔對方的損失。此處指您須承擔因您違約或您的家人、訪客造成損毀而令業主蒙受的損失（第3條）。" },
      { term: "轉租", plain_explanation: "把單位（或其一部分）租給其他人。未經業主書面同意不可進行（第2條）。" },
      { term: "重大違約", plain_explanation: "嚴重違反租約，嚴重至足以讓對方終止租約（第4條）。" },
      { term: "沒收", plain_explanation: "作為後果而失去財物。如您違約，業主可保留全部或部分按金（第4條）。" },
    ],
    key_dates: ZH_KEY_DATES,
    key_risks: [
      { issue: "違約時按金可被全部或部分沒收（第4條）", rating: "medium", exposure_hkd: "最高 84,000" },
      { issue: "您須承擔您、家人或訪客造成的損失（第3條）", rating: "medium", exposure_hkd: "無上限，視乎損毀情況" },
      { issue: "租金逾期超過15天，或違約在14天內未糾正，業主可收回單位（第4條）", rating: "high", exposure_hkd: "失去單位，另加欠租及費用" },
    ],
    procedure_timeline: ZH_PROCEDURE_TIMELINE,
    disclaimer: "本文件只是淺白語言撮要，並非法律意見。如事件對您有切身影響，請諮詢律師或免費法律諮詢服務（例如當值律師服務）。",
  },
  business_executive: {
    in_short: "為期兩年的住宅租約，月租 28,000 港元；84,000 港元按金有被沒收風險；首十二個月鎖定，其後可以兩個月通知期提前終止。",
    simplified_text: `行政摘要

- 尖沙咀住宅單位租約，2026年9月1日至2028年8月31日，月租 28,000 港元，不包括差餉、地租及管理費（第1條）。
- 資金風險：按金 84,000 港元（三個月租金），違約時可被全部或部分沒收（第1條、第4條）。
- 彌償條款無上限，並涵蓋家人、訪客及受邀者的行為（第3條）——簽署前應交法律部門審閱。
- 首十二個月不可退出；其後任何一方可以兩個月書面通知終止（第4條）。

商業影響

在可行使退租權之前，最低承擔為十二個月租金合共 336,000 港元，另加按金。租金逾期超過15天，或書面通知後14天內未糾正違約，即觸發業主收回單位及沒收按金的權利（第4條），故每月繳租日期屬硬性期限。未經書面同意不得轉租或轉讓（第2條），中途轉手空間為零。

供法律團隊查閱的原文條款：定義及租金（第1條）、用途限制（第2條）、彌償及業主過失豁免（第3條）、終止及沒收（第4條）、香港法律及非專屬管轄權（第5條）。`,
    glossary: [
      { term: "彌償", plain_explanation: "承諾補償業主因租客違約，或因租客家人、訪客造成損毀而蒙受的損失；本租約中無上限（第3條）。" },
      { term: "退租條款", plain_explanation: "以兩個月書面通知提前終止的權利，僅在首十二個月後方可行使（第4條）。" },
      { term: "沒收", plain_explanation: "業主可保留全部或部分 84,000 港元按金，以抵銷欠租、損害賠償或復原費用（第4條）。" },
      { term: "收回單位", plain_explanation: "業主在嚴重違約時重收單位並終止租約的權利，且不影響其他補救（第4條）。" },
      { term: "轉讓", plain_explanation: "把租約轉移予第三方——未經事先書面同意不得進行（第2條）。" },
    ],
    key_dates: ZH_KEY_DATES,
    key_risks: [
      { issue: "無上限彌償，涵蓋家人、訪客及受邀者（第3條）", rating: "high", exposure_hkd: "無上限" },
      { issue: "違約時按金可被全部或部分沒收（第4條）", rating: "medium", exposure_hkd: "最高 84,000" },
      { issue: "租金逾期15天以上或14天內未糾正違約可致收回單位（第4條）", rating: "high", exposure_hkd: "失去單位，另加欠租、賠償及復原費用" },
      { issue: "首十二個月鎖定期，退租條款未能生效（第4條）", rating: "low", exposure_hkd: "最低租金承擔 336,000" },
    ],
    procedure_timeline: ZH_PROCEDURE_TIMELINE,
    disclaimer: "本摘要僅供內部商業分流之用，不能取代法律意見，亦不應作為財務決策的依據。",
  },
  disputes_client: {
    in_short: "這是您與業主之間已簽署的租約，訂明雙方的規則——包括一旦發生爭議時關鍵的期限及按金後果。",
    simplified_text: `目前情況

本文件是租約本身，並非法庭文件。它規範您與 Fortune Harbour Properties Limited 就海景花園3座12樓B室的關係，租期由2026年9月1日至2028年8月31日（第1條）。文件本身未啟動任何爭議程序——它只訂明一旦發生爭議時適用的規則。

剛發生了甚麼

租約訂明租金（每月 28,000 港元，第1條）、按金（84,000 港元，第1條）、單位用途（第2條）、您對業主的彌償責任（第3條），以及提前終止的方式（第4條）。租約受香港法律管限，香港法院有非專屬管轄權（第5條）。

接下來會怎樣

本文件不產生任何聆訊或存檔期限。重要的是合約期限：每月1日交租；租金逾期15天可觸發業主收回單位的權利；收到書面違約通知後有14天糾正期；提前終止須兩個月通知，且首十二個月內不可生效（第1條、第4條）。

需要留意的地方

如租金逾期超過15天，或通知後14天內未糾正違約，業主可收回單位、終止租約，並全部或部分沒收按金（第4條）。第3條的彌償責任無上限，並涵蓋家人及訪客的行為，惟業主本身的疏忽或故意失責所致的損失除外。這些條款只說明雙方的立場，並不決定任何爭議的勝負。`,
    glossary: [
      { term: "非專屬管轄權", plain_explanation: "香港法院可審理本租約的爭議，但不排除在其他地方進行法律程序（第5條）。" },
      { term: "收回單位", plain_explanation: "業主在嚴重違約後重收單位並終止租約（第4條）。" },
      { term: "沒收", plain_explanation: "業主保留全部或部分按金，以抵銷欠租、損害賠償或復原費用（第4條）。" },
      { term: "彌償", plain_explanation: "您須承擔因您違約或您的家人、訪客的行為而令業主蒙受的損失（第3條）。" },
      { term: "無損權利", plain_explanation: "和解商討的標記，一般不可向法庭披露。本租約沒有此字眼，但一旦發生爭議便會相關。" },
    ],
    key_dates: ZH_KEY_DATES,
    key_risks: [
      { issue: "違約時按金可被沒收，金額由業主酌情決定（第4條）", rating: "medium", exposure_hkd: "最高 84,000" },
      { issue: "無上限彌償，包括家人及訪客的行為（第3條）", rating: "high", exposure_hkd: "無上限" },
      { issue: "收回單位終止租約後，業主其他補救仍然保留（第4條）", rating: "high", exposure_hkd: "失去單位，另加追討的欠租、賠償及復原費用" },
    ],
    procedure_timeline: ZH_PROCEDURE_TIMELINE,
    disclaimer: "本說明旨在協助您理解文件內容，並不改變或增加您的律師已提供的法律意見。如需就本摘要採取任何行動，請先與您的法律團隊商討。",
  },
};

export async function mockTransformDocument(personaConfig: PersonaConfig): Promise<StructuredOutput> {
  await delay(MOCK_DRAFT_DELAY_MS);
  const { persona, language } = personaConfig;
  const content = language === "zh-Hant" ? ZH_CONTENT[persona] : EN_CONTENT[persona];
  // parse() keeps the mock honest: if the schema evolves, the demo fails loudly, not subtly.
  return StructuredOutputSchema.parse({
    persona,
    language,
    document_type: "contract_clause",
    source_references: SOURCE_REFERENCES,
    confidence_flags: language === "zh-Hant" ? ZH_CONFIDENCE_FLAGS : EN_CONFIDENCE_FLAGS,
    ...content,
    ...(language === "bilingual" ? { zh_hant: ZH_CONTENT[persona] } : {}),
  });
}

export async function mockSelfCheckFlags(): Promise<string[]> {
  await delay(MOCK_SELF_CHECK_DELAY_MS);
  // The self-check finding nothing is itself the demo story: draft flagged one point,
  // the second pass confirmed nothing was dropped or invented.
  return [];
}
