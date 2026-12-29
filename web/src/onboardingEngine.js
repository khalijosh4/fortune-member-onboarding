"use strict";
/* ═══════════════════════════════════════════════════════════════
   FORTUNE SACCO — Enhanced Onboarding Widget — v7
   Steps: Identity → Consent → Personal → Address → Occupation                               
          → Products → Services → Referral → Nominees → Documents → Payment
   ═══════════════════════════════════════════════════════════════ */

const Config = {
  // ── API ROOT ─────────────────────────────────────────────────
  // Where the widget sends every backend request.
  //   Real Java backend : 'http://10.10.1.170:8087/api'
  //   Local mock server : 'http://localhost:5000/api'
  // Change this ONE value when the API moves. Do not use a leading "/api".
  apiBase: import.meta.env.VITE_API_BASE || '/api',
  registrationFee: 150,
  sharesDeposit:   0,
  sharesCost:      100,
  minShares:       5,
  devMode: false,
  payment: {
    initialDelayMs: 5000,
    pollIntervalMs: 5000,
    pollTimeoutMs: 120000,
    maxPollAttempts: 24,
    retryDelayMs: 3000
  },
  draft: {
    // Keep a local working copy and sync authenticated drafts to the backend.
    apiEnabled: true,
    autosaveIntervalMs: 20000
  },
  session: { inactivityTimeoutMs: 10 * 60 * 1000, inactivityWarningMs: 60 * 1000 },

  steps: [
    { id:  1, title: 'Verify phone',       eyebrow: 'Identity verification'     },
    { id:  2, title: 'Consent',            eyebrow: 'Data processing & T&C'     },
    { id:  3, title: 'Personal details',   eyebrow: 'About you'                 },
    { id:  4, title: 'Address',            eyebrow: 'Where you live'            },
    { id:  5, title: 'Occupation',         eyebrow: 'Income & occupation'       },
    { id:  6, title: 'A/C & Products', eyebrow: 'Choose your account'       },
    { id:  7, title: 'Services',           eyebrow: 'Additional services'       },
    { id:  8, title: 'Referral',           eyebrow: 'Optional'                  },
    { id:  9, title: 'Nominee',            eyebrow: 'Next of kin'               },
    { id: 10, title: 'Documents',          eyebrow: 'KYC uploads'               },
    { id: 11, title: 'Payment',            eyebrow: 'Mandatory fees'            },
  ],
};

/* The backend's employmentStatus contract predates the Occupation list.
   Map the richer occupation choices onto the four accepted values so a
   "self employed / business owner" selection is not rejected as invalid. */
function backendEmploymentStatus(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^retired$/i.test(v)) return 'Retired';
  if (/^(casual\s*\/\s*contract|contract)$/i.test(v)) return 'Contract';
  if (/self[\s-]*employed|business\s*owner/i.test(v)) return 'Self-Employed';
  return 'Employed';
}

/* ── STATIC LOCATION MASTER DATA ─────────────────────────────
   Initial release uses the supplied Kenya master data.
   The UI is already structured so this can later be replaced
   by API/database fetches without changing the address fields.
   ─────────────────────────────────────────────────────────────── */
const LocationData = {
  countries: [
    { id: 689, name: 'KENYA' }
  ],
  counties: [
    { id: 200, name: 'BARINGO', parentId: 689 },
    { id: 224, name: 'BOMET', parentId: 689 },
    { id: 227, name: 'BUNGOMA', parentId: 689 },
    { id: 228, name: 'BUSIA', parentId: 689 },
    { id: 220, name: 'ELGEYO MARAKWET', parentId: 689 },
    { id: 185, name: 'EMBU', parentId: 689 },
    { id: 206, name: 'GARISSA', parentId: 689 },
    { id: 231, name: 'HOMABAY', parentId: 689 },
    { id: 210, name: 'ISIOLO', parentId: 689 },
    { id: 863, name: 'KAJIADO', parentId: 689 },
    { id: 225, name: 'KAKAMEGA', parentId: 689 },
    { id: 223, name: 'KERICHO', parentId: 689 },
    { id: 187, name: 'KIAMBU', parentId: 689 },
    { id: 202, name: 'KILIFI', parentId: 689 },
    { id: 182, name: 'KIRINYAGA', parentId: 689 },
    { id: 233, name: 'KISII', parentId: 689 },
    { id: 230, name: 'KISUMU', parentId: 689 },
    { id: 212, name: 'KITUI', parentId: 689 },
    { id: 201, name: 'KWALE', parentId: 689 },
    { id: 222, name: 'LAIKIPIA', parentId: 689 },
    { id: 204, name: 'LAMU', parentId: 689 },
    { id: 213, name: 'MACHAKOS', parentId: 689 },
    { id: 214, name: 'MAKUENI', parentId: 689 },
    { id: 208, name: 'MANDERA', parentId: 689 },
    { id: 209, name: 'MARSABIT', parentId: 689 },
    { id: 189, name: 'MERU', parentId: 689 },
    { id: 232, name: 'MIGORI', parentId: 689 },
    { id: 830, name: 'MOMBASA', parentId: 689 },
    { id: 184, name: 'MURANGA', parentId: 689 },
    { id: 186, name: 'NAIROBI', parentId: 689 },
    { id: 842, name: 'NAKURU', parentId: 689 },
    { id: 221, name: 'NANDI', parentId: 689 },
    { id: 874, name: 'NAROK', parentId: 689 },
    { id: 852, name: 'NYAMIRA', parentId: 689 },
    { id: 188, name: 'NYANDARUA', parentId: 689 },
    { id: 183, name: 'NYERI', parentId: 689 },
    { id: 217, name: 'SAMBURU', parentId: 689 },
    { id: 229, name: 'SIAYA', parentId: 689 },
    { id: 205, name: 'TAITA TAVETA', parentId: 689 },
    { id: 203, name: 'TANA RIVER', parentId: 689 },
    { id: 211, name: 'THARAKA NITHI', parentId: 689 },
    { id: 876, name: 'THIKA', parentId: 689 },
    { id: 218, name: 'TRANS NZOIA', parentId: 689 },
    { id: 215, name: 'TURKANA', parentId: 689 },
    { id: 219, name: 'UASIN GISHU', parentId: 689 },
    { id: 226, name: 'VIHIGA', parentId: 689 },
    { id: 207, name: 'WAJIR', parentId: 689 },
    { id: 216, name: 'WEST POKOT', parentId: 689 }
  ],
  cities: [
    { id: 1015, name: 'MWEA EAST SUB-COUNTY', parentId: 182 },
    { id: 1014, name: 'MWEA WEST SUB-COUNTY', parentId: 182 },
    { id: 1038, name: 'KIRINYAGA EAST SUB-COUNTY', parentId: 182 },
    { id: 1027, name: 'KIRINYAGA CENTRAL SUB-COUNTY', parentId: 182 },
    { id: 1039, name: 'KIRINYAGA WEST SUB-COUNTY', parentId: 182 },
    { id: 995, name: 'OTHAYA', parentId: 183 },
    { id: 994, name: 'KIENI', parentId: 183 },
    { id: 999, name: 'MUKURWEINI', parentId: 183 },
    { id: 850, name: 'NYERI TOWN CONSTITUENCY', parentId: 183 },
    { id: 996, name: 'MATHIRA', parentId: 183 },
    { id: 997, name: 'TETU', parentId: 183 },
    { id: 964, name: 'MARAGUA', parentId: 184 },
    { id: 960, name: 'KANGEMA', parentId: 184 },
    { id: 959, name: 'KIGUMO', parentId: 184 },
    { id: 965, name: 'MATHIOYA', parentId: 184 },
    { id: 955, name: 'GATANGA', parentId: 184 },
    { id: 957, name: 'KANDARA', parentId: 184 },
    { id: 956, name: 'KIHARU', parentId: 184 },
    { id: 1101, name: 'MBEERE NORTH', parentId: 185 },
    { id: 1102, name: 'MBEERE SOUTH', parentId: 185 },
    { id: 1103, name: 'RUNYENJES', parentId: 185 },
    { id: 840, name: 'MANYATTA', parentId: 185 },
    { id: 1107, name: 'Embu Town', parentId: 185 },
    { id: 1088, name: 'EMBAKASI WEST', parentId: 186 },
    { id: 1089, name: 'EMBAKASI CENTRAL', parentId: 186 },
    { id: 1090, name: 'EMBAKASI SOUTH', parentId: 186 },
    { id: 1091, name: 'EMBAKASI NORTH', parentId: 186 },
    { id: 1092, name: 'DAGORETTI NORTH', parentId: 186 },
    { id: 1093, name: 'DAGORETTI SOUTH', parentId: 186 },
    { id: 1094, name: 'KAMUKUNJI', parentId: 186 },
    { id: 1095, name: 'ROYSAMBU', parentId: 186 },
    { id: 1096, name: 'RUARAKA', parentId: 186 },
    { id: 649, name: 'WESTLANDS', parentId: 186 },
    { id: 640, name: 'MATHARE', parentId: 186 },
    { id: 639, name: 'MAKADARA', parentId: 186 },
    { id: 630, name: 'KIBRA', parentId: 186 },
    { id: 629, name: 'KASARANI', parentId: 186 },
    { id: 620, name: 'EMBAKASI EAST', parentId: 186 },
    { id: 610, name: 'STAREHE', parentId: 186 },
    { id: 619, name: "LANG'ATA", parentId: 186 },
    { id: 1109, name: 'KIAMBU', parentId: 187 },
    { id: 1106, name: 'Thika', parentId: 187 },
    { id: 1110, name: 'Ol-Kalou', parentId: 188 },
    { id: 860, name: 'RWAMBITI', parentId: 201 },
    { id: 861, name: 'KIANJIRU', parentId: 201 },
    { id: 862, name: 'RAIMU', parentId: 201 },
    { id: 932, name: 'MARURUMO', parentId: 202 },
    { id: 933, name: 'NGANGA', parentId: 202 },
    { id: 855, name: 'KIANGUENYI', parentId: 203 },
    { id: 856, name: 'GACIGI', parentId: 203 },
    { id: 886, name: 'NDIMI', parentId: 204 },
    { id: 887, name: 'THAITA', parentId: 204 },
    { id: 888, name: 'MBETI', parentId: 204 },
    { id: 885, name: 'KARIKO', parentId: 204 },
    { id: 851, name: 'RUKENYA', parentId: 205 },
    { id: 852, name: 'KIRITINI', parentId: 205 },
    { id: 853, name: 'MIKARA', parentId: 205 },
    { id: 854, name: 'NGIROCHE', parentId: 205 },
    { id: 941, name: 'MATHIGAINI', parentId: 206 },
    { id: 940, name: 'KOMBOINI', parentId: 206 },
    { id: 891, name: 'KIANJEGE', parentId: 207 },
    { id: 890, name: 'KIAGA', parentId: 207 },
    { id: 889, name: 'KANYEI', parentId: 207 },
    { id: 892, name: 'KATHARE', parentId: 207 },
    { id: 904, name: 'GACHARU', parentId: 208 },
    { id: 905, name: 'NYANGIO', parentId: 208 },
    { id: 906, name: 'SAGANA', parentId: 208 },
    { id: 907, name: 'THINGIRICHI', parentId: 208 },
    { id: 908, name: 'MUKUI', parentId: 208 },
    { id: 857, name: 'GUAMA', parentId: 209 },
    { id: 859, name: 'NDUNDUINI', parentId: 209 },
    { id: 858, name: 'KIARURI', parentId: 209 },
    { id: 939, name: 'KARIKOINI', parentId: 210 },
    { id: 938, name: 'MBETI', parentId: 210 },
    { id: 880, name: 'KAITHERI', parentId: 211 },
    { id: 879, name: 'KAGUYU', parentId: 211 },
    { id: 881, name: 'KIMANDI', parentId: 211 },
    { id: 900, name: 'KIBINGOTI', parentId: 212 },
    { id: 898, name: 'NGUGUINE', parentId: 212 },
    { id: 899, name: 'RUIRU', parentId: 212 },
    { id: 897, name: 'KIANGAI', parentId: 212 },
    { id: 927, name: 'MUTHIGI', parentId: 213 },
    { id: 928, name: 'KIUNGA', parentId: 213 },
    { id: 883, name: 'NDUINI', parentId: 215 },
    { id: 882, name: 'KARIA', parentId: 215 },
    { id: 884, name: 'NGARU', parentId: 215 },
    { id: 911, name: 'KANGU', parentId: 216 },
    { id: 910, name: 'KAMIGWA', parentId: 216 },
    { id: 909, name: 'KITHIRITI', parentId: 216 },
    { id: 930, name: 'RUKANGA', parentId: 217 },
    { id: 929, name: 'KIANDEGWA', parentId: 217 },
    { id: 931, name: 'KIRWARA', parentId: 217 },
    { id: 903, name: 'KAGIOINI', parentId: 218 },
    { id: 902, name: 'KANYOKORA', parentId: 218 },
    { id: 901, name: 'MUKURE', parentId: 218 },
    { id: 916, name: 'KAMUNYANGE', parentId: 219 },
    { id: 918, name: 'MIUU', parentId: 219 },
    { id: 917, name: 'RIA GICHERU', parentId: 219 },
    { id: 915, name: 'MUGAMBACIURA', parentId: 219 },
    { id: 878, name: 'KIRUNDA', parentId: 220 },
    { id: 875, name: 'KAGUMO', parentId: 220 },
    { id: 876, name: 'KABARI', parentId: 220 },
    { id: 877, name: 'KAGUYU', parentId: 220 },
    { id: 926, name: 'KIAMACIRI', parentId: 221 },
    { id: 925, name: 'KIANJOGU', parentId: 221 },
    { id: 895, name: 'GITAKU', parentId: 222 },
    { id: 894, name: 'MAITHARUI', parentId: 222 },
    { id: 893, name: "KIANJANG'A", parentId: 222 },
    { id: 896, name: 'KITHUMBI', parentId: 222 },
    { id: 870, name: 'RUNGETO', parentId: 223 },
    { id: 867, name: 'THIRIKWA', parentId: 223 },
    { id: 868, name: 'NYANGEINI', parentId: 223 },
    { id: 869, name: 'KABARI', parentId: 223 },
    { id: 934, name: 'KARIRA', parentId: 224 },
    { id: 935, name: 'NYAIKUNGU', parentId: 224 },
    { id: 871, name: 'NGERWE', parentId: 225 },
    { id: 872, name: 'NGIRIAMBU', parentId: 225 },
    { id: 873, name: 'KANJUU', parentId: 226 },
    { id: 874, name: 'MIRICHI', parentId: 226 },
    { id: 912, name: 'KIMBIMBI', parentId: 227 },
    { id: 913, name: 'MATHANGAUTA', parentId: 227 },
    { id: 914, name: 'KIRIMARA', parentId: 227 },
    { id: 864, name: 'THIMU', parentId: 228 },
    { id: 863, name: 'GATU', parentId: 228 },
    { id: 920, name: 'IKURUNGU', parentId: 229 },
    { id: 919, name: 'ITANGI', parentId: 229 },
    { id: 921, name: 'KARIRA NDAWA', parentId: 229 },
    { id: 924, name: 'GATHIGIRIRI', parentId: 230 },
    { id: 922, name: 'KIARUKUNGU', parentId: 230 },
    { id: 923, name: 'MAHIGAINI', parentId: 230 },
    { id: 936, name: 'KIRATINA', parentId: 231 },
    { id: 937, name: 'MBUINJERU', parentId: 231 },
    { id: 865, name: 'THUMAITA', parentId: 232 },
    { id: 866, name: 'KARIRU', parentId: 232 },
    { id: 943, name: 'RURII', parentId: 233 },
    { id: 942, name: 'KIMURU', parentId: 233 },
    { id: 659, name: 'ISLAND', parentId: 830 },
    { id: 650, name: 'CHANGAMWE', parentId: 830 },
    { id: 669, name: 'LIKONI', parentId: 830 },
    { id: 660, name: 'KISAUNI', parentId: 830 },
    { id: 984, name: 'RONGAI', parentId: 842 },
    { id: 987, name: 'KURESOI SOUTH', parentId: 842 },
    { id: 970, name: 'NJORO', parentId: 842 },
    { id: 985, name: 'GILGIL', parentId: 842 },
    { id: 977, name: 'BAHATI', parentId: 842 },
    { id: 968, name: 'NAKURU TOWN EAST', parentId: 842 },
    { id: 978, name: 'MURESOI NORTH', parentId: 842 },
    { id: 988, name: 'NAIVASHA', parentId: 842 },
    { id: 976, name: 'MOLO', parentId: 842 },
    { id: 974, name: 'NAKURU TOWN WEST', parentId: 842 },
    { id: 967, name: 'SUBUKIA', parentId: 842 },
    { id: 1005, name: 'MAKONGENI', parentId: 852 },
    { id: 1099, name: 'KAJIADO EAST', parentId: 863 },
    { id: 1098, name: 'KAJIADO WEST', parentId: 863 },
    { id: 1097, name: 'KAJIADO CENTRAL', parentId: 863 },
    { id: 1050, name: 'KAJIADO NORTH', parentId: 863 },
    { id: 1100, name: 'KAJIADO SOUTH', parentId: 863 },
    { id: 1061, name: 'NAROK', parentId: 874 },
    { id: 1082, name: "MOI'S BRIDGE", parentId: 894 }
  ],
  districts: [
    { id: 77, name: 'KIBRA', parentId: 630 },
    { id: 56, name: 'KAJIADO NORTH', parentId: 1050 },
    { id: 12, name: 'Mutithi', parentId: 1014 },
    { id: 13, name: 'Kabare Location', parentId: 1038 },
    { id: 14, name: 'Baragwi', parentId: 1038 },
    { id: 17, name: 'Thiba Location', parentId: 1014 },
    { id: 18, name: 'Wamumu Location', parentId: 1014 },
    { id: 22, name: 'Tebere Location', parentId: 1015 },
    { id: 41, name: 'Kerugoya Location', parentId: 1027 },
    { id: 43, name: 'Kutus', parentId: 1027 },
    { id: 44, name: 'Kanyeki-ini Location', parentId: 1027 },
    { id: 67, name: 'CENTRAL NAIROBI', parentId: 610 },
    { id: 68, name: 'DAGORETI', parentId: 619 },
    { id: 69, name: 'EMBAKASI', parentId: 620 },
    { id: 70, name: 'KASARANI', parentId: 629 },
    { id: 78, name: 'MADARAKA', parentId: 639 },
    { id: 79, name: 'PUMWANI', parentId: 640 },
    { id: 80, name: 'WESTLANDS', parentId: 649 },
    { id: 101, name: 'Mutira', parentId: 1027 },
    { id: 112, name: 'Nthawa Ward', parentId: 1101 },
    { id: 113, name: 'Muminji Ward', parentId: 1101 },
    { id: 114, name: 'Evurore Ward', parentId: 1101 },
    { id: 116, name: 'Mavuria Ward', parentId: 1102 },
    { id: 117, name: 'Makima Ward', parentId: 1102 },
    { id: 118, name: 'Mwea Ward', parentId: 1102 },
    { id: 119, name: 'Kiambere Ward', parentId: 1102 },
    { id: 120, name: 'Kyeni North', parentId: 1103 },
    { id: 121, name: 'Kyeni South Ward', parentId: 1103 },
    { id: 122, name: 'Kagaari North Ward', parentId: 1103 },
    { id: 123, name: 'Kagaari South Ward', parentId: 1103 },
    { id: 102, name: 'Kangai', parentId: 1015 },
    { id: 103, name: 'Murinduko', parentId: 1015 },
    { id: 104, name: 'Gathigiriri', parentId: 1015 },
    { id: 105, name: 'Njukiini', parentId: 1038 },
    { id: 106, name: 'Kiine', parentId: 1039 },
    { id: 107, name: 'Kariti', parentId: 1039 },
    { id: 108, name: 'Kithimu Ward', parentId: 840 },
    { id: 109, name: 'Nginda Ward', parentId: 840 },
    { id: 110, name: 'Ruguru-Ngandori Ward', parentId: 840 },
    { id: 111, name: 'Kirimari Ward', parentId: 840 },
    { id: 124, name: 'Westlands', parentId: 649 },
    { id: 129, name: 'Ol-kalou', parentId: 1110 },
    { id: 131, name: 'Kirimukuyu', parentId: 996 },
    { id: 132, name: 'Konyu', parentId: 996 },
    { id: 133, name: 'Iriani', parentId: 996 },
    { id: 134, name: 'Magutu', parentId: 996 },
    { id: 135, name: 'Ruguru', parentId: 996 },
    { id: 125, name: 'Thika', parentId: 1106 },
    { id: 127, name: 'Embu Town', parentId: 1107 },
    { id: 128, name: 'Kahawa West', parentId: 1109 },
    { id: 130, name: 'Karatina Town', parentId: 996 }
  ]
};

/* ── API ────────────────────────────────────────────────────── */
// Backend tokens can arrive under different field names depending on the
// deployed auth setup (JWT access token, id token, or a bare session token).
// Normalise them into Store.state.sessionToken so every later call gets the
// `Authorization: Bearer <token>` header.
function captureToken(res) {
  if (!res) return null;
  const d = res.data && typeof res.data === 'object' ? res.data : res;
  return d.accessToken || d.token || d.jwt || d.idToken || d.sessionToken
      || res.accessToken || res.token || res.jwt || res.idToken || res.sessionToken
      || null;
}

// Extra protection for local/native errors and legacy cached validation messages.
function customerDisplayMessage(value) {
  const text = String(value || '');
  if (/ORA-\d+|SQL(?:Syntax|Grammar|Exception)|invalid sql|bad sql|jdbc|hibernate|java\.[a-z]|Traceback|stack trace|<html|nginx|CORS|Config\.apiBase|https?:\/\/|[A-Z]:\\/i.test(text))
    return 'We could not complete this request. Please retry or contact support with your application reference.';
  return text;
}

const Api = (() => {
  function publicMessage(status, body, path) {
    const code = String(body?.error?.code || body?.code || '');
    const raw = String(body?.error?.message || body?.message || body?.data?.message || '');
    if (status >= 500) return 'We could not complete this request right now. Please try again shortly. If you have paid, do not pay again.';
    if (status === 401 || ['TOKEN_EXPIRED','SESSION_EXPIRED','INVALID_TOKEN'].includes(code))
      return 'Please verify your phone or email again to continue. Your saved progress and payment reference will be kept.';
    if (status === 413) return 'This file is too large. Please upload a smaller file within the displayed limit.';
    if (status === 429) return 'Too many attempts. Please wait a little before trying again.';
    if (status === 403) return 'This request could not be authorised. Please retry or contact support.';
    if (/already.*(registered|exists)|already.*member/i.test(raw)) return 'These details are already registered. Please contact support.';
    if (/otp|verification code/i.test(raw)) return 'The verification code is incorrect or has expired. Please request another code and retry.';
    if (/kyc.*expir|verification.*expir/i.test(raw)) return 'Your identity verification has expired. Please repeat the identity checks. Any completed payment remains recorded.';
    if (/face|liveness|selfie/i.test(path)) return 'We could not complete the camera check. Please follow the capture instructions and retry.';
    if (/ocr|document/i.test(path)) return 'We could not verify the document. Please upload a clear image with the entire card visible and retry.';
    if (/referrer/i.test(path)) return 'We could not find or confirm that referrer. Check the number and retry.';
    if (/stk-push/i.test(path)) return 'We could not confirm whether a payment prompt was sent. Do not pay again if you already received one. Contact support if necessary.';
    if (/\/application\/submit/.test(path)) return 'We could not submit your application. Your payment reference has been kept. Check your details and retry submission; do not pay again.';
    return 'We could not complete this request. Check your details and retry, or contact support with your application reference.';
  }

  // Successful responses can also contain provider messages. Never render arbitrary server text.
  function cleanMessages(value, path) {
    if (Array.isArray(value)) return value.map(v => cleanMessages(v, path));
    if (!value || typeof value !== 'object') return value;
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (/^(message|reason|failureReason|resultDescription|responseDescription|customerMessage|description|resultDesc)$/i.test(key) && typeof v === 'string') {
        out[key] = value.match === true || value.verified === true || value.live === true || value.selfieCaptured === true
          ? 'Verification completed.' : publicMessage(400, {message:v}, path);
      } else out[key] = cleanMessages(v, path);
    }
    return out;
  }

  async function send(path, opts) {
    let response;
    try { response = await fetch(Config.apiBase + path, opts); }
    catch (cause) {
      console.error('[api network]', opts.method, path, cause);
      throw new Error('We could not connect. Check your internet connection and retry. If you have paid, do not pay again.');
    }
    const body = await response.json().catch(() => null);
    if (!response.ok || !body || body.success === false) {
      const code = String(body?.error?.code || body?.code || '');
      const requestId = String(body?.meta?.requestId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
      console.error('[api failure]', {path, status:response.status, code, requestId});
      // Match explicit authentication codes, never generic words such as "invalid SQL".
      if (response.status === 401 || ['TOKEN_EXPIRED','SESSION_EXPIRED','INVALID_TOKEN'].includes(code)) {
        await SessionManager.invalidate('Please verify your phone or email again. Your progress and payment reference have been kept.');
        throw SessionManager.sessionError();
      }
      const kycExpired = code === 'KYC_EXPIRED' || (code === 'INVALID_APPLICATION_STATE'
        && /(?:KYC|identity verification)(?: verification)? (?:has )?expired/i.test(String(body?.error?.message || '')));
      if (kycExpired) Recovery.expire();
      const error = new Error(publicMessage(response.status, body, path) + (requestId ? ' Support reference: ' + requestId + '.' : ''));
      error.kycExpired = kycExpired;
      error.status = response.status;
      error.code = code;
      throw error;
    }
    return cleanMessages(body, path);
  }
  async function request(path, method = 'GET', data = null) {
    const headers = {'Content-Type':'application/json'};
    if (Store.state.sessionToken) headers.Authorization = `Bearer ${Store.state.sessionToken}`;
    return send(path, {method, headers, ...(data != null ? {body:JSON.stringify(data)} : {})});
  }
  async function multipart(path, fd) {
    const headers = {};
    if (Store.state.sessionToken) headers.Authorization = `Bearer ${Store.state.sessionToken}`;
    return send(path, {method:'POST', headers, body:fd});
  }
  async function ocrExtract(docKind, file) {
    const fd = new FormData();
    fd.append('data', new Blob([JSON.stringify({ appRef: Store.state.appRef, docType: docKind, idNumber: String(Store.state.fields.idNumber || '').trim(), fullName: [Store.state.fields.firstName, Store.state.fields.middleName, Store.state.fields.lastName].filter(Boolean).join(' '), dob: Store.state.fields.dob })], { type: 'application/json' }));
    fd.append('file', file, file.name);
    return multipart('/ocr/extract', fd);
  }
  return {
    sendOtp:      (phone, channel = 'phone')  => request(Store.state.resumeRequested || Store.state.authRequired ? '/auth/resume/send-otp' : '/auth/send-otp',    'POST', channel === 'email' ? { email: phone } : { phoneNumber: phone }),
    verifyOtp:    (phone, code, ref)          => request('/auth/verify-otp',  'POST', { phoneNumber: phone, otpCode: code, otpReference: ref }),
    sendEmailOtp: (email)                     => request(Store.state.resumeRequested || Store.state.authRequired ? '/auth/resume/send-email-otp' : '/auth/send-email-otp',    'POST', { email }),
    verifyEmailOtp:(email, code, ref)         => request('/auth/verify-email-otp',  'POST', { email, otpCode: code, otpReference: ref }),
    checkMember:  (idNumber)            => request(`/member/exists/${idNumber}`),
    resumableDrafts: () => request('/application/drafts/resume'),
    resumeDraft: id => request('/application/drafts/' + encodeURIComponent(id) + '/resume'),
    saveDraftFile: (id,kind,file) => { const fd=new FormData();fd.append('file',file,file.name);return multipart('/application/drafts/'+encodeURIComponent(id)+'/files/'+kind,fd); },
    draftFile: async (id,kind) => {
      const r=await fetch(Config.apiBase+'/application/drafts/'+encodeURIComponent(id)+'/files/'+kind,{headers:{Authorization:'Bearer '+Store.state.sessionToken},cache:'no-store'});
      if (!r.ok) throw new Error('Saved documents could not be restored. Please sign in again or upload them again.');
      return r.blob();
    },
    createDraft: data => request('/application/drafts', 'POST', data),
    updateDraft: (id, data) => request('/application/drafts/' + encodeURIComponent(id), 'PUT', data),
    verifyIprs:   (idNumber, dob, name) => request('/iprs/verify', 'POST', { appRef: Store.state.appRef, idNumber, dateOfBirth: dob, fullName: name }),
    ocrExtract:   (docKind, file)       => ocrExtract(docKind, file),
    referrer: (number) => request('/referrers/' + encodeURIComponent(number), 'GET'),
    livenessSession: (appRef) => request('/kyc/liveness/session', 'POST', {appRef}),
    livenessVerify: (fd) => multipart('/kyc/liveness/verify', fd),
    stkPush:      (payload)             => request('/payment/stk-push', 'POST', payload),
    pollPayment:  (ref)                 => request(`/payment/status/${ref}`),
    submit:       (fd)                  => multipart('/application/submit', fd),
  };
})();

/* ── STORE ──────────────────────────────────────────────────── */
const Store = (() => {
  const DRAFT_KEY = 'sacco_draft_v3';
  function generateAppRef() {
    let ref;
    do {
      ref = 'FNS-' + String(Math.floor(100000 + Math.random() * 900000));
    } while (ref === state.appRef);
    return ref;
  }
  const state = {
    step: 1, loading: false,     otpSent: false, verified: false,
    channel: 'phone', emailOtpSent: false, emailVerified: false, emailOtpReference: null,
    appRef: 'FNS-' + String(Math.floor(100000 + Math.random() * 900000)),
    otpReference: null, sessionToken: null, mpesaReceiptNumber: null,
    paymentAmount: null, checkoutRequestId: null, paymentStatus: null,
    paymentStartedAt: null, paymentPending: false, iprsStatus: null,
    memberExists: false,
    idValidationStatus: 'idle',
    idValidationMessage: '',
    idValidationRequest: 0,
    idValidationFingerprint: null,
    iprsVerifiedFingerprint: null,
    documentVerificationId: null, livenessVerificationId: null, kycGeneration: 0, ocrGeneration: 0,
    ocrStatus: 'idle', ocrExtracted: null, ocrMatches: null, ocrBusy: false,
    livenessVerified: false, selfieCaptured: false, livenessScore: null, livenessBusy: false,
    selfieImage: null, faceModelsLoaded: false, faceModelsError: '',
    fields: { shareCount: '5' }, errors: {},
    fileNames: {}, files: {}, filePreviews: {},
    nominees: [],
    services: { internetBanking: false, mobileBanking: false, paybill: false },
    selectedProducts: [],
    standingOrder: { enabled: false, amount: '', frequency: 'Monthly', weekday: 'Monday', monthday: '1' },
    paybillDetails: { number: '', businessName: '', alertPhone: '', alertPhone2: '' },
    consentGiven: false, tcAccepted: false,
    draftId: null, draftStatus: 'NEW', currentStep: 1, lastCompletedStep: 0,
    stepHistory: [], lastSavedAt: null, saveInProgress: false, autosaveEnabled: true,
    paymentPollAttempts: 0, sessionInvalidated: false, sessionGeneration: 0
  };

  function resetSession(invalidated = false) {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (_) {}
    try { sessionStorage.removeItem('sacco_pending_payment_v1'); } catch (_) {}
    Object.assign(state,{sessionGeneration:state.sessionGeneration+1,kycGeneration:(state.kycGeneration||0)+1,ocrGeneration:(state.ocrGeneration||0)+1,documentVerificationId:null,livenessVerificationId:null,step:1,loading:false,otpSent:false,verified:false,channel:'phone',emailOtpSent:false,emailVerified:false,emailOtpReference:null,appRef:generateAppRef(),otpReference:null,sessionToken:null,mpesaReceiptNumber:null,paymentAmount:null,checkoutRequestId:null,paymentStatus:null,paymentStartedAt:null,paymentPending:false,iprsStatus:null,memberExists:false,idValidationStatus:'idle',idValidationMessage:'',idValidationRequest:0,idValidationFingerprint:null,iprsVerifiedFingerprint:null,ocrStatus:'idle',ocrExtracted:null,ocrMatches:null,ocrBusy:false,livenessVerified:false,selfieCaptured:false,livenessScore:null,livenessBusy:false,livenessLimitReached:false,selfieImage:null,faceModelsLoaded:false,faceModelsError:'',fields:{shareCount:'5'},errors:{},fileNames:{},files:{},filePreviews:{},nominees:[],services:{internetBanking:false,mobileBanking:false,paybill:false},selectedProducts:[],standingOrder:{enabled:false,amount:'',frequency:'Monthly',weekday:'Monday',monthday:'1'},paybillDetails:{number:'',businessName:'',alertPhone:'',alertPhone2:''},consentGiven:false,tcAccepted:false,draftId:null,draftStatus:'NEW',currentStep:1,lastCompletedStep:0,stepHistory:[],lastSavedAt:null,saveInProgress:false,autosaveEnabled:!invalidated,paymentPollAttempts:0,sessionInvalidated:invalidated});
    delete state._computedPaymentTotal;
    for (const key of ['authRequired','resumeStep','recoveryOwner','submissionStatus','submissionMessage','loadingPayment','previousPaymentAttempts','resumeRequested','recoveryChoices','recoveryLoading','recoveryLookupPending','kycRenewalRequired']) delete state[key];
  }

  function serializable() {
    const fields = {};
    Object.keys(state.fields).forEach(k => { if (k !== 'otp' && k !== 'emailOtp') fields[k] = state.fields[k]; });
    return {
      draftId: state.draftId, appRef: state.appRef, currentStep: state.step,
      authRequired: state.authRequired === true, resumeStep: state.resumeStep || null, recoveryOwner: state.recoveryOwner || null, submissionStatus: state.submissionStatus || null, submissionMessage: state.submissionMessage || '',
      idValidationStatus: state.idValidationStatus, memberExists: state.memberExists,
      idValidationMessage: state.idValidationMessage, iprsStatus: state.iprsStatus,
      idValidationFingerprint: state.idValidationFingerprint,
      iprsVerifiedFingerprint: state.iprsVerifiedFingerprint,
      emailVerified: state.emailVerified,
      ocrStatus: state.ocrStatus === 'verified' ? 'needs-recheck' : state.ocrStatus,
      // Keep only the opaque server-issued verification references so a
      // same-tab refresh can resubmit them; the pass flags themselves are
      // re-derived from these references and the backend still validates them.
      documentVerificationId: state.documentVerificationId || null,
      livenessVerificationId: state.livenessVerificationId || null,
      lastCompletedStep: state.lastCompletedStep, draftStatus: state.draftStatus,
      fields, services: state.services, selectedProducts: state.selectedProducts,
      standingOrder: state.standingOrder, paybillDetails: state.paybillDetails,
      consentGiven: state.consentGiven, tcAccepted: state.tcAccepted,
      nominees: state.nominees, channel: state.channel, verified: state.verified,
      // Persisted so a same-tab refresh can continue without re-doing OTP.
      sessionToken: state.sessionToken,
      payment: { checkoutRequestId: state.checkoutRequestId, paymentAmount: state.paymentAmount,
        paymentStatus: state.paymentStatus, paymentStartedAt: state.paymentStartedAt,
        mpesaReceiptNumber: state.mpesaReceiptNumber, pollAttempts: state.paymentPollAttempts },
      stepHistory: state.stepHistory, savedAt: new Date().toISOString()
    };
  }

  function localSave() {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(serializable())); } catch (_) {}
  }

  // Applies a saved draft object (from local sessionStorage) back onto the
  // live state so the member continues where they left off after a refresh.
  function hydrate(d) {
    if (!d) return;
    state.authRequired = d.authRequired === true; state.resumeStep = d.resumeStep || null; state.recoveryOwner = d.recoveryOwner || null;
    state.submissionStatus = d.submissionStatus || null; state.submissionMessage = d.submissionMessage || '';
    if (d.fields) Object.assign(state.fields, d.fields);
    if (d.idValidationStatus) state.idValidationStatus = d.idValidationStatus;
    if (typeof d.memberExists === 'boolean') state.memberExists = d.memberExists;
    if (typeof d.idValidationMessage === 'string') state.idValidationMessage = d.idValidationMessage;
    if (d.iprsStatus) state.iprsStatus = d.iprsStatus;
    if (d.idValidationFingerprint) state.idValidationFingerprint = d.idValidationFingerprint;
    if (d.iprsVerifiedFingerprint) state.iprsVerifiedFingerprint = d.iprsVerifiedFingerprint;
    if (d.services) Object.assign(state.services, d.services);
    if (Array.isArray(d.selectedProducts)) state.selectedProducts = d.selectedProducts.filter(x => typeof x === 'string');
    else if (typeof d.selectedProduct === 'string' && d.selectedProduct && d.selectedProduct !== 'jiinue') state.selectedProducts = [d.selectedProduct === 'junior' ? 'thamani-junior' : d.selectedProduct];
    if (d.standingOrder) {
      Object.assign(state.standingOrder, d.standingOrder);
      if (!state.standingOrder.weekday) state.standingOrder.weekday = 'Monday';
      if (!state.standingOrder.monthday) state.standingOrder.monthday = '1';
    }
    if (d.paybillDetails) Object.assign(state.paybillDetails, d.paybillDetails);
    if (typeof d.consentGiven === 'boolean') state.consentGiven = d.consentGiven;
    if (typeof d.tcAccepted === 'boolean') state.tcAccepted = d.tcAccepted;
    if (typeof d.emailVerified === 'boolean') state.emailVerified = d.emailVerified;
    if (d.ocrStatus) state.ocrStatus = d.ocrStatus;
    // Restore the server-issued KYC references; their presence proves the
    // verification already passed and lets resubmission send them back.
    if (typeof d.documentVerificationId === 'string' && d.documentVerificationId) {
      state.documentVerificationId = d.documentVerificationId;
      state.ocrMatches = true;
      state.ocrStatus = 'verified';
    }
    if (typeof d.livenessVerificationId === 'string' && d.livenessVerificationId) {
      state.livenessVerificationId = d.livenessVerificationId;
      if (!state.selfieCaptured) state.livenessVerified = true;
    }
    if (d.appRef) state.appRef = d.appRef;
    if (d.draftId) state.draftId = d.draftId;
    if (d.channel) state.channel = d.channel;
    if (typeof d.verified === 'boolean') state.verified = d.verified;
    if (d.sessionToken) state.sessionToken = d.sessionToken;
    if (Array.isArray(d.nominees)) state.nominees = d.nominees.filter(n => n && typeof n === 'object');
    if (d.currentStep) state.step = state.currentStep = Number(d.currentStep);
    if (d.lastCompletedStep) state.lastCompletedStep = Number(d.lastCompletedStep);
    if (d.stepHistory) state.stepHistory = d.stepHistory;
    if (d.payment && typeof d.payment === 'object') Object.assign(state, { checkoutRequestId:d.payment.checkoutRequestId || null, paymentAmount:d.payment.paymentAmount || null, paymentStatus:d.payment.paymentStatus || null, paymentStartedAt:d.payment.paymentStartedAt || null, mpesaReceiptNumber:d.payment.mpesaReceiptNumber || null, paymentPollAttempts:Number(d.payment.pollAttempts || 0) });
  }

  function loadDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY); if (!raw) return;
      hydrate(JSON.parse(raw));
    } catch (_) {}
  }

  function markStepStarted(step) {
    state.step = state.currentStep = step;
    const existing = state.stepHistory.find(x => x.step === step && !x.completedAt);
    if (!existing) state.stepHistory.push({ step, status:'STARTED', startedAt:new Date().toISOString() });
  }

  function markStepCompleted(step) {
    const entry = [...state.stepHistory].reverse().find(x => x.step === step && !x.completedAt);
    if (entry) { entry.completedAt = new Date().toISOString(); entry.status = 'COMPLETED'; }
    else state.stepHistory.push({ step, status:'COMPLETED', startedAt:new Date().toISOString(), completedAt:new Date().toISOString() });
    state.lastCompletedStep = Math.max(state.lastCompletedStep, step);
  }

  function markStepStatus(step, status) {
    const entry = [...state.stepHistory].reverse().find(x => x.step === step && !x.completedAt);
    if (entry) entry.status = status;
    else state.stepHistory.push({ step, status, startedAt:new Date().toISOString() });
  }

  function stopAutosave() {
    state.autosaveEnabled = false;
  }

  function startAutosave() {
    state.autosaveEnabled = true;
  }

  let draftQueue = Promise.resolve();
  async function saveDraft(reason = 'AUTOSAVE') {
    if (state.sessionInvalidated || state.recoveryLoading || state.recoveryChoices || state.recoveryLookupPending) return false;
    localSave(); // Always persist locally before any network work.
    state.lastSavedAt = new Date();
    if (!Config.draft.apiEnabled || !state.sessionToken) return true;
    const snapshot = serializable(), generation = state.sessionGeneration;
    const payload = {
      appRef: snapshot.appRef, currentStep: snapshot.currentStep,
      lastCompletedStep: snapshot.lastCompletedStep, draftStatus: snapshot.draftStatus, reason,
      fields: {...snapshot.fields, __widget: {
        nominees: snapshot.nominees, services: snapshot.services, selectedProducts: snapshot.selectedProducts,
        standingOrder: snapshot.standingOrder, paybillDetails: snapshot.paybillDetails,
        consentGiven: snapshot.consentGiven, tcAccepted: snapshot.tcAccepted,
        // Round-trip the opaque KYC references so a resume on another tab,
        // browser or device can resubmit without repeating OCR/liveness.
        documentVerificationId: snapshot.documentVerificationId,
        livenessVerificationId: snapshot.livenessVerificationId
      }},
      services: snapshot.services, selectedProducts: snapshot.selectedProducts,
      standingOrder: snapshot.standingOrder, paybillDetails: snapshot.paybillDetails,
      consentGiven: snapshot.consentGiven, tcAccepted: snapshot.tcAccepted,
      payment: snapshot.payment, stepHistory: snapshot.stepHistory, savedAt: snapshot.savedAt
    };
    const work = async () => {
      if (state.sessionInvalidated || generation !== state.sessionGeneration) return false;
      state.saveInProgress = true;
      try {
        const response = state.draftId
          ? await Api.updateDraft(state.draftId, payload) : await Api.createDraft(payload);
        if (state.sessionInvalidated || generation !== state.sessionGeneration) return false;
        const data = response.data || response;
        if (!data.draftId) throw new Error('Draft response did not contain a draft ID.');
        state.draftId = data.draftId; state.draftSyncError = false;
        localSave();
        return true;
      } catch (_) {
        if (generation === state.sessionGeneration) state.draftSyncError = true;
        return false; // Local working copy is retained if server syncing fails.
      } finally {
        if (generation === state.sessionGeneration) state.saveInProgress = false;
      }
    };
    const pending = draftQueue.then(work, work);
    draftQueue = pending.then(() => undefined, () => undefined);
    return pending;
  }

  return { state, loadDraft, hydrate, saveDraft, cacheDraft: localSave, stopAutosave, startAutosave, resetSession, markStepStarted, markStepCompleted, markStepStatus, serializable };
})();

/* ── SESSION MANAGEMENT ─────────────────────────────────────── */
const SessionManager = (() => {
  function sessionError(message='Registration session has ended.') {
    const e = new Error(message);
    e.sessionInvalidated = true;
    return e;
  }

  async function invalidate(message) {
    if (Store.state.sessionInvalidated) return;
    Store.stopAutosave();
    SessionActivity.clear();
    Store.state.resumeStep = Store.state.resumeStep || Store.state.step;
    Store.state.recoveryOwner = Store.state.recoveryOwner || {
      channel: Store.state.channel,
      contact: String(Store.state.channel === 'email' ? Store.state.fields.email : Store.state.fields.phone).trim().toLowerCase()
    };
    Object.assign(Store.state, {sessionGeneration:Store.state.sessionGeneration+1,
      kycGeneration:(Store.state.kycGeneration||0)+1, ocrGeneration:(Store.state.ocrGeneration||0)+1, sessionToken:null, verified:false, otpSent:false, emailOtpSent:false,
      otpReference:null, emailOtpReference:null, authRequired:true,
      sessionInvalidated:false, loading:false, step:1});
    delete Store.state.fields.otp; delete Store.state.fields.emailOtp;
    Store.cacheDraft();
    try { PaymentUI.stopTimers(); PaymentUI.close(); } catch (_) {}
    UI.hideSessionWarning(); UI.hideSessionExpired(); UI.renderStep();
    UI.toast('Please verify the same phone or email again. Your progress and payment reference have been kept.', 'warning');
  }

  function startOver() {
    if (Store.state.checkoutRequestId && !confirm('This application has a payment reference. Starting over will clear local recovery details. Record the application reference and contact support if you have paid. Start a separate application?')) return;
    try { PaymentUI.stopTimers(); } catch (_) {}
    SessionActivity.clear();
    Store.resetSession(false);
    UI.hideSessionExpired();
    UI.hideSessionWarning();
    UI.renderStepper();
    UI.renderStep();
    document.getElementById('s-ref-display').textContent = `Ref: ${Store.state.appRef}`;
    SessionActivity.start();
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function continueSession() {
    if (Store.state.sessionInvalidated) return;
    UI.hideSessionWarning();
    SessionActivity.touch();
  }

  return { sessionError, invalidate, startOver, continueSession };
})();

const SessionActivity = (() => {
  let timer = null, warning = null;

  function clear() {
    if (timer) clearTimeout(timer);
    if (warning) clearTimeout(warning);
    timer = warning = null;
  }

  function start() {
    clear();
    if (Store.state.sessionInvalidated) return;
    schedule();
  }

  function touch() {
    if (Store.state.sessionInvalidated) return;
    UI.hideSessionWarning();
    schedule();
  }

  function schedule() {
    clear();
    if (Store.state.sessionInvalidated) return;

    const t = Math.max(Config.session.inactivityTimeoutMs, 60000);
    const w = Math.min(Config.session.inactivityWarningMs, t - 1000);

    warning = setTimeout(() => {
      if (!Store.state.sessionInvalidated) UI.showSessionWarning(Math.ceil((t - w) / 1000));
    }, w);

    timer = setTimeout(() => {
      if (!Store.state.sessionInvalidated) {
        SessionManager.invalidate('Your registration session ended because there was no activity for a while. Start a new application to register another member.');
      }
    }, t);
  }

  return { start, touch, clear };
})();

/* ── VALIDATE ───────────────────────────────────────────────── */
const Validate = (() => {
  const phone    = v => /^(07|01)\d{8}$/.test((v||'').trim()) ? null : 'Enter a valid Kenyan number (07 or 01)';
  const required = (v, label='Field') => (v||'').trim() ? null : `${label} is required`;
  const email    = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v||'').trim()) ? null : 'Enter a valid email address';
  const idNo     = v => /^\d{7,9}$/.test((v||'').trim()) ? null : 'Enter a valid 7–9 digit ID number';
  const otp      = v => /^\d{4,8}$/.test((v||'').trim()) ? null : 'Enter the OTP from your phone';
  const dob      = v => {
    if (!v) return 'Date of birth is required';
    const age = (Date.now() - new Date(v)) / (365.25*24*3600*1000);
    if (age < 18) return 'Must be at least 18 years old';
    if (age > 70) return 'Please verify the date entered';
    return null;
  };

  function step(id, fields, otpSent, stateFiles, state, options) {
    const e = {};
    const f = n => (fields[n]||'').trim();
    const add = (n, err) => { if (err) e[n] = err; };

    if (id === 1) {
      if (state.channel === 'email') {
        add('email', email(f('email')));
        if (state.emailOtpSent) add('emailOtp', otp(f('emailOtp')));
      } else {
        add('phone', phone(f('phone')));
        if (otpSent) add('otp', otp(f('otp')));
      }
    }
    if (id === 2) {
      if (!state.consentGiven) e['consent']   = 'You must consent to data processing to proceed';
      if (!state.tcAccepted)   e['tcAccepted'] = 'You must accept the Terms & Conditions to proceed';
    }
    if (id === 3) {
      add('salutation', required(f('salutation'), 'Salutation'));
      add('firstName', required(f('firstName'), 'First name'));
      add('middleName', required(f('middleName'), 'Middle name'));
      add('lastName',  required(f('lastName'),  'Last name'));
      add('dob',       dob(f('dob')));
      add('gender',    required(f('gender'),    'Gender'));
      add('idNumber',  idNo(f('idNumber')));
      if (!e['idNumber']) {
        if (state.memberExists || state.idValidationStatus === 'exists') {
          e['idNumber'] = 'ID number already exists in our records. Please contact support for further assistance.';
        } else if (state.idValidationStatus !== 'verified' || state.iprsStatus !== 'verified') {
          e['idNumber'] = state.idValidationMessage || 'Please complete ID and identity verification before continuing.';
        }
      }
      add('phone', required(f('phone'), 'Mobile number') || phone(f('phone')));
      if (f('email')) add('email', email(f('email')));
    }
    if (id === 4) {
      add('countryId', required(f('countryId'), 'Country of residence'));
      add('countyId',  required(f('countyId'), 'County / Region'));
      add('cityId',    required(f('cityId'), 'Town / City'));
      add('postalAddress', required(f('postalAddress'), 'Postal address'));
      add('physicalAddress', required(f('physicalAddress'), 'Residential address'));
      add('nearestBranch', required(f('nearestBranch'), 'Nearest branch'));

      if (f('countryId') && f('countryId') !== '689') {
        e['countryId'] = 'Only the supplied Kenya location master data is currently available';
      }
    }
    if (id === 5) {
      add('employmentStatus', required(f('employmentStatus'), 'Occupation'));
      const noEmployer = ['Casual / Contract','Retired'].includes(f('employmentStatus'));
      if (!noEmployer) {
        add('employerName', required(f('employerName'), 'Employer / business name'));
        add('workAddress',  required(f('workAddress'),  'Work address'));
      }
    }
    if (id === 6) {
      const shares = parseInt(f('shareCount'), 10);
      if (!Number.isInteger(shares) || shares < Config.minShares) {
        e['shareCount'] = `Minimum ${Config.minShares} shares are required`;
      }
      const so = (state && state.standingOrder) || {};
      if (so.enabled) {
        const amount = Number(so.amount);
        if (!Number.isFinite(amount) || amount < 500) {
          e['standingOrder'] = 'Enter a standing order amount of at least KES 500, or turn the standing order off.';
        }
        if (so.frequency === 'Weekly') {
          if (!so.weekday) e['standingOrderDay'] = 'Select the day of the week for the standing order.';
        } else {
          const day = Number(so.monthday);
          if (!Number.isInteger(day) || day < 1 || day > 31) {
            e['standingOrderDay'] = 'Select the day of the month for the standing order.';
          }
        }
      }
    }

    if (id === 8 && f('referralStaffNo')) {
      if (!/^[0-9]{1,20}$/.test(f('referralStaffNo').trim())) e.referralStaffNo = 'Enter a numeric member number';
      else if (state.referrerVerifiedNumber !== f('referralStaffNo').trim()) e.referralStaffNo = 'Look up and confirm the referrer before continuing';
    }
    // Step 7 is optional.
    if (id === 9) {
      if (typeof collectNominees === 'function') collectNominees();
      const list = Array.isArray(state.nominees) ? state.nominees : [];
      if (!list.length) {
        e['nominees'] = 'Please add at least one nominee.';
      } else {
        let filled = 0, total = 0;
        list.forEach((n, i) => {
          if (n.name || n.relationship) filled++;
          if (!n.name.trim()) e[`nom-${i}-name`] = 'Nominee name is required';
          if (!['Spouse','Child','Parent','Sibling','Other'].includes(n.relationship)) e[`nom-${i}-rel`] = 'Select a valid relationship';
          if (String(n.name || '').trim().length > 100) e[`nom-${i}-name`] = 'Nominee name must not exceed 100 characters';
          if (String(n.phone || '').trim() && !/^(07|01)\d{8}$/.test(String(n.phone).trim())) e[`nom-${i}-phone`] = 'Enter a valid 10-digit nominee phone starting with 07 or 01';
          const alloc = Number(n.allocation);
          if (Number.isFinite(alloc)) total += alloc;
          if (!n.under18) {
            if (!n.phone || phone(n.phone)) e[`nom-${i}-phone`] = 'A phone number is required for nominees aged 18+';
          }
        });
        if (!filled) e['nominees'] = 'Please fill in the nominee details.';
        if (Math.abs(total - 100) > 0.01) e['nomAllocation'] = `Allocations must total exactly 100% (currently ${total.toFixed(1)}%).`;
      }
    }
    if (id === 10) {
      ['idFront','idBack','passport'].forEach(fid => {
        if (!stateFiles || !stateFiles[fid]) e[fid] = 'Document is required';
      });
      if (!stateFiles || !stateFiles.signature) e['signature'] = 'Signature is required';
      // Only verify the ID scan / liveness while the applicant is actively on
      // the Documents step. Submission and resubmission must trust the KYC
      // result already recorded on the application; the backend re-checks the
      // stored evidence, so the user is never asked to repeat the match.
      if (!options || options.skipKycReverification !== true) {
        if (state.ocrMatches !== true || !state.documentVerificationId) e['idFront'] = 'National ID OCR must match the verified personal details before continuing.';
        if ((!state.livenessVerified && !state.selfieCaptured) || !state.livenessVerificationId) e['liveness'] = 'Please complete the liveness (face) check before continuing.';
      }
    }
    // Payment mobile number is optional. If supplied, it must be a valid Kenyan number.
    // When left blank, the verified mobile number from Step 1 is used automatically.
    if (id === 11 && !state.checkoutRequestId) {
      if (f('paymentPhone') && phone(f('paymentPhone'))) {
        e['paymentPhone'] = phone(f('paymentPhone'));
      }
      // Safety net: the backend requires these fields, so never let payment
      // start (e.g. from a resumed old draft) while any of them is blank.
      const missing = [];
      if (!f('salutation'))      missing.push('Salutation');
      if (!f('middleName'))      missing.push('Middle name');
      if (!f('phone'))           missing.push('Mobile number');
      if (!f('physicalAddress')) missing.push('Residential address');
      if (!stateFiles || !stateFiles.signature) missing.push('Signature');
      if (missing.length) e['requiredSummary'] = 'Complete the following before paying: ' + missing.join(', ') + '.';
    }
    // Paybill validation if paybill service chosen
    if (id === 7) {
      if (state.services.mobileBanking && phone(f('phone'))) e.services = 'A valid mobile number is required for Mobile Banking. Add it under Personal Details.';
      if (state.services.internetBanking && (!f('email') || email(f('email')))) e.services = 'A valid email address is required for Internet Banking. Add it under Personal Details.';
    }
    if (id === 7 && state.services.paybill) {
	// do not remove incase validation is needed in future
     // if (!state.paybillDetails.number)       e['paybillNumber']       = 'Paybill number is required';
      if (!state.paybillDetails.businessName) e['paybillBusinessName'] = 'Business name is required';
      if (!state.paybillDetails.alertPhone)   e['paybillAlertPhone']   = 'Primary alert phone is required';
    }
    return { ok: Object.keys(e).length === 0, errors: e };
  }
  return { step };
})();

/* ── NOMINEES — shared helpers (used by UI, Validate and App closures) ── */
function ensureNominees() {
  const state = Store.state;
  if (Array.isArray(state.nominees) && state.nominees.length) return;
  const f = state.fields;
  if (f.nomName || f.nomRel || f.nomPhone || f.nomIdNumber) {
    state.nominees = [{
      name: f.nomName || '', relationship: f.nomRel || '',
      phone: f.nomPhone || '', idNumber: f.nomIdNumber || '',
      under18: String(f.nomUnder18 || '') === 'on',
      allocation: Number(f.nomAlloc) || 100
    }];
  } else {
    state.nominees = [];
  }
}

function collectNominees() {
  const state = Store.state;
  const cards = document.querySelectorAll('[data-nominee-card]');
  if (!cards.length) return; // Other steps must not erase existing nominees.
  const list = [];
  cards.forEach((card, i) => {
    const go = q => card.querySelector(q)?.value || '';
    const chk = q => card.querySelector(q)?.checked === true;
    const alloc = parseFloat(go(`#nom-${i}-alloc`));
    list.push({
      name: go(`#nom-${i}-name`),
      relationship: go(`#nom-${i}-rel`),
      phone: go(`#nom-${i}-phone`),
      idNumber: go(`#nom-${i}-id`),
      under18: chk(`#nom-${i}-under18`),
      allocation: Number.isFinite(alloc) ? alloc : 0
    });
  });
  state.nominees = list;
  // Mirror the primary nominee into the legacy flat fields the submit payload uses.
  const primary = list[0] || {};
  state.fields.nomName = primary.name || '';
  state.fields.nomRel = primary.relationship || '';
  state.fields.nomPhone = primary.phone || '';
  state.fields.nomIdNumber = primary.idNumber || '';
  state.fields.nomAlloc = primary.allocation != null && primary.allocation !== '' ? String(primary.allocation) : '';
  state.fields.nomUnder18 = primary.under18 ? 'on' : '';
}

/* ── UI ─────────────────────────────────────────────────────── */
const UI = (() => {
  const { state } = Store;

  function field(id, label, inputHtml, req = true, hint = '') {
    const err = customerDisplayMessage(state.errors[id] || '');
    return `
      <div class="s-field${err ? ' error' : ''}" data-field="${id}">
        <label class="s-label" for="${id}">
          ${label}
          ${req ? '<span class="s-required">*</span>' : '<span class="s-optional">(optional)</span>'}
        </label>
        ${hint ? `<span class="s-hint">${hint}</span>` : ''}
        ${inputHtml}
        <span class="s-err" role="alert">${escHtml(err)}</span>
      </div>`;
  }

  function input(id, type='text', placeholder='', extra='') {
    const val = state.fields[id] ? `value="${escHtml(state.fields[id])}"` : '';
    return `<input class="s-input" type="${type}" id="${id}" ${val} placeholder="${placeholder}" autocomplete="off" ${extra}>`;
  }

  function select(id, options, placeholder='Select…') {
    const cur = state.fields[id] || '';
    const opts = options.map(([v,l]) => `<option value="${v}"${cur===v?' selected':''}>${l}</option>`).join('');
    return `<div class="s-select-wrap"><select class="s-select" id="${id}"><option value="">${placeholder}</option>${opts}</select></div>`;
  }

  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function sectionTitle(icon, text) {
    return `<div class="s-section-title">${icon} ${text}</div>`;
  }

  /* ══════════════════════════════════════════
     STEP HTML GENERATORS
     ══════════════════════════════════════════ */

  function stepIdentity() {
    if (state.recoveryChoices) {
      return `<p>Select the application you want to continue.</p><select id="resume-choice" class="s-select">${state.recoveryChoices.map(d=>`<option value="${escHtml(d.draftId)}">${escHtml(d.appRef)} — ${d.submitted?'Already submitted':d.paid?'Payment received':'Step '+d.currentStep}</option>`).join('')}</select><button type="button" class="s-btn s-btn-primary" id="resume-load">Resume selected application</button>`;
    }
    if (state.verified) {
      const displayValue = state.channel === 'email' ? state.fields.email : state.fields.phone;
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:1rem 0;">
          <span class="s-verified-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            ${state.channel === 'email' ? 'Email verified' : 'Phone verified'}
          </span>
          <span style="font-size:0.9rem;color:var(--s-navy-soft);font-weight:500;">${escHtml(displayValue)}</span>
        </div>
        <p style="font-size:0.85rem;color:var(--s-slate);">Your identity is confirmed. Click Continue to proceed.</p>`;
    }

    // Channel toggle (Phone / Email), like the previous customer onboarding.
    const channelTabs = `
      <div style="margin-bottom:1rem">
        <label><input id="resume-application" type="checkbox" ${state.resumeRequested || state.authRequired ? 'checked' : ''} ${state.otpSent || state.emailOtpSent || state.authRequired ? 'disabled' : ''}> Resume a saved application</label>
        <p class="s-hint">Use the same phone number or email used for your original OTP. A completed payment will be retained.</p>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:1.25rem;">
        <button type="button" class="s-chan-btn ${state.channel !== 'email' ? 'selected' : ''}" data-channel="phone" style="flex:1;">📱 Phone</button>
        <button type="button" class="s-chan-btn ${state.channel === 'email' ? 'selected' : ''}" data-channel="email" style="flex:1;">✉️ Email</button>
      </div>
      <p style="font-size:0.78rem;color:var(--s-slate);margin-bottom:1rem;">If you experience any delays in phone OTP, please use your email address to verify.</p>`;

    if (state.channel === 'email') {
      const emailField = field('email', 'Email address',
        `<input class="s-input" type="email" id="email" value="${escHtml(state.fields.email||'')}" placeholder="you@example.com" autocomplete="email" ${state.emailOtpSent ? 'readonly' : ''}>`,
        true, 'An OTP will be sent to this address');
      if (!state.emailOtpSent) return `${channelTabs}${emailField}`;
      const otpField = field('emailOtp', 'One-time password',
        `<div class="s-otp-row">${[0,1,2,3,4,5].map(i =>
          `<input class="s-input" type="text" id="eotp-${i}" maxlength="1" inputmode="numeric" style="text-align:center;font-size:1.3rem;font-weight:700;padding:0.75rem 0.3rem;" aria-label="Email OTP digit ${i+1}">`
        ).join('')}</div>`, true);
      return `${channelTabs}${emailField}${otpField}
        <div class="s-otp-meta">
          <span id="eotp-timer">Resend in <strong id="eotp-countdown">60s</strong></span>
          <button type="button" class="s-resend-btn" id="eotp-resend" disabled>Resend OTP</button>
        </div>
        <p style="font-size:0.78rem;color:var(--s-slate);margin-top:8px;">An OTP was sent to ${escHtml(state.fields.email)}.</p>`;
    }

    const phoneField = field('phone', 'Mobile number',
      `<input class="s-input" type="tel" id="phone" value="${escHtml(state.fields.phone||'')}" placeholder="07XXXXXXXX" maxlength="10" autocomplete="tel" ${state.otpSent ? 'readonly' : ''}>`,
      true, 'Safaricom or Airtel number you have access to');
    if (!state.otpSent) return `${channelTabs}${phoneField}`;
    const otpField = field('otp', 'One-time password',
      `<div class="s-otp-row">${[0,1,2,3,4,5].map(i =>
        `<input class="s-input" type="text" id="otp-${i}" maxlength="1" inputmode="numeric" style="text-align:center;font-size:1.3rem;font-weight:700;padding:0.75rem 0.3rem;" aria-label="OTP digit ${i+1}">`
      ).join('')}</div>`, true);
    return `${channelTabs}${phoneField}${otpField}
      <div class="s-otp-meta">
        <span id="otp-timer">Resend in <strong id="otp-countdown">60s</strong></span>
        <button type="button" class="s-resend-btn" id="otp-resend" disabled>Resend OTP</button>
      </div>
      <p style="font-size:0.78rem;color:var(--s-slate);margin-top:8px;">An OTP was sent to ${escHtml(state.fields.phone)}.</p>`;
  }

  function stepConsent() {
    const consentErr = state.errors['consent'] || '';
    const tcErr      = state.errors['tcAccepted'] || '';
    return `
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>', 'Data Processing Consent')}
        <div class="s-consent-box${consentErr ? ' error' : ''}">
          <label class="s-consent-check">
            <input type="checkbox" id="consentCheckbox" ${state.consentGiven ? 'checked' : ''}>
            <span class="s-consent-text">
              I consent to Fortune SACCO collecting, processing, and storing my personal data —
              including identity verification via IPRS — for the purposes of providing SACCO membership
              services and regulatory compliance, in accordance with the
              <strong>Kenya Data Protection Act, 2019</strong>.
              I understand I may withdraw this consent at any time by contacting the SACCO.
            </span>
          </label>
          ${consentErr ? `<p style="color:var(--s-error);font-size:0.78rem;margin-top:8px;font-weight:600;">⚠ ${consentErr}</p>` : ''}
        </div>
      </div>

      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>', 'Terms & Conditions')}
        <div class="s-consent-box${tcErr ? ' error' : ''}">
          <div style="margin-bottom:0.75rem;">
            <button type="button" class="s-btn s-btn-ghost" id="open-tc-btn" style="font-size:0.85rem;">
              📄 Read Full Terms &amp; Conditions
            </button>
          </div>
          <label class="s-consent-check">
            <input type="checkbox" id="tcCheckbox" ${state.tcAccepted ? 'checked' : ''}>
            <span class="s-consent-text">
              I have read and agree to Fortune SACCO's <span class="s-tc-link" id="tc-inline-link">Terms &amp; Conditions</span>,
              including membership rules, fee structures, and digital services policy.
            </span>
          </label>
          ${tcErr ? `<p style="color:var(--s-error);font-size:0.78rem;margin-top:8px;font-weight:600;">⚠ ${tcErr}</p>` : ''}
        </div>
      </div>

      <div style="background:var(--s-amber-bg);border:1px solid var(--s-amber);border-radius:var(--s-r-md);padding:0.9rem 1rem;font-size:0.8rem;color:#92400e;">
        ⚠ <strong>Important:</strong> Without your consent and acceptance of our Terms &amp; Conditions, we are unable to process your membership application.
      </div>`;
  }

  function stepPersonal() {
    const idCheckHtml = (() => {
      switch (state.idValidationStatus) {
        case 'checking-cbs':
          return `<div class="s-iprs-checking"><div class="s-spin-sm"></div> Checking ID number in our records…</div>`;
        case 'exists':
          return `<span class="s-iprs-badge failed">⚠ ID number already exists in our records. Please contact support for further assistance.</span>`;
        case 'error':
          return `<span class="s-iprs-badge failed">⚠ ${escHtml(state.idValidationMessage || 'We could not verify your ID number. Please try again.')}</span>`;
        case 'invalid':
          return `<span class="s-iprs-badge failed">⚠ Please enter a valid 7–9 digit Kenyan National ID number.</span>`;
        case 'awaiting-details':
          return `<span class="s-iprs-badge verified">✓ ID number is available</span>`;
        case 'checking-iprs':
        case 'verified':
        case 'failed':
          return `<span class="s-iprs-badge verified">✓ ID number is available</span>`;
        default:
          return '';
      }
    })();

    const iprsHtml = (() => {
      if (!state.iprsStatus) return '';
      if (state.iprsStatus === 'checking') return `<div class="s-iprs-checking"><div class="s-spin-sm"></div> Verifying with IPRS…</div>`;
      if (state.iprsStatus === 'verified') return `<span class="s-iprs-badge verified">✓ ID verified</span>`;
      if (state.iprsStatus === 'failed') return `<span class="s-iprs-badge failed">⚠ IPRS could not verify — please check your details</span>`;
      return '';
    })();

    return `
      ${state.kycRenewalRequired ? `<div class="s-consent-box"><p>Your previous identity verification expired. Check your saved details and verify them again. Your application reference and any completed payment are retained.</p><button type="button" class="s-btn s-btn-primary" id="s-iprs-renew" ${['checking','checking-iprs'].includes(state.idValidationStatus)?'disabled':''}>Repeat identity checks</button></div>` : ''}
      <div class="s-grid">
        ${field('salutation','Salutation', select('salutation',[['Mr','Mr'],['Mrs','Mrs'],['Miss','Miss'],['Ms','Ms'],['Dr','Dr']]), true)}
        ${field('firstName','First name', input('firstName','text','e.g. James'))}
        ${field('middleName','Middle name', input('middleName','text',''), true)}
        ${field('lastName','Last name', input('lastName','text','e.g. Kariuki'))}
        ${field('dob','Date of birth', input('dob','date',''), true, 'Must be 18–70 years old')}
        ${field('gender','Gender', select('gender',[['Male','Male'],['Female','Female'],['Prefer not to say','Prefer not to say']]))}
      </div>
      <div class="s-field${state.errors.idNumber ? ' error' : ''}">
        <label class="s-label" for="idNumber">National ID number <span class="s-required">*</span></label>
        <span class="s-hint">7–9 digit Kenyan National ID</span>
        <input class="s-input" type="number" id="idNumber" value="${escHtml(state.fields.idNumber||'')}" placeholder="e.g. 23456789">
        ${idCheckHtml}
        ${iprsHtml}
        <span class="s-err" role="alert">${state.errors.idNumber||''}</span>
      </div>
      ${field('phone','Mobile number', `<input class="s-input" type="tel" id="phone" value="${escHtml(state.fields.phone||'')}" placeholder="07XXXXXXXX or 01XXXXXXXX" maxlength="10" inputmode="numeric" autocomplete="tel" ${state.channel === 'phone' ? 'readonly aria-readonly="true"' : ''}>`, true, state.channel === 'phone' ? 'Verified by phone OTP; cannot be changed here.' : 'Required. Safaricom or Airtel number you can access.')}
      ${field('email','Email address', `<input class="s-input" type="email" id="email" value="${escHtml(state.fields.email||'')}" placeholder="you@example.com" autocomplete="email" ${state.channel === 'email' ? 'readonly aria-readonly="true"' : ''}>`, false, state.channel === 'email' ? 'Verified by email OTP; cannot be changed here.' : 'Optional. Required if you select Internet Banking.')}`;
  }

  function stepAddress() {
    const countryOptions = LocationData.countries.map(x => [String(x.id), x.name]);
    const selectedCountryId = Number(state.fields.countryId || 689);
    const selectedCountyId = Number(state.fields.countyId || 0);
    const selectedCityId = Number(state.fields.cityId || 0);

    const countyOptions = LocationData.counties
      .filter(x => x.parentId === selectedCountryId)
      .map(x => [String(x.id), x.name]);

    const cityOptions = LocationData.cities
      .filter(x => x.parentId === selectedCountyId)
      .map(x => [String(x.id), x.name]);

    const districtOptions = LocationData.districts
      .filter(x => x.parentId === selectedCityId)
      .map(x => [String(x.id), x.name]);

    const selectedCountryName =
      LocationData.countries.find(x => x.id === selectedCountryId)?.name || '';
    const selectedCountyName =
      LocationData.counties.find(x => x.id === selectedCountyId)?.name || '';
    const selectedCityName =
      LocationData.cities.find(x => x.id === selectedCityId)?.name || '';

    // Keep the existing backend-compatible text fields while also retaining IDs.
    if (!state.fields.country) state.fields.country = selectedCountryName;
    if (selectedCountyName) state.fields.county = selectedCountyName;
    if (selectedCityName) state.fields.town = selectedCityName;

    const branches = [
      ['-99','Head Office'],['-98','Kerugoya'],['-97','Kianyaga'],['-96','Kagumo'],
      ['-95','Kiamutugu'],['-94','Kibirigwi'],['-93','Karumandi'],['-92','Kimunye'],
      ['-88','Kiangai'],['-86','Baricho'],['-87','Sagana'],['-85','Mwea'],['-84','Kagio'],
      ['-83','Kutus'],['-82','Nairobi'],['-81','Makutano'],['-80','Githure'],
      ['-79','Ongata Rongai'],['-78','Ruai'],['-72','Karatina'], ['-73','Riakiania']
    ];

    const dependentSelect = (id, options, placeholder, disabled = false) => {
      const current = String(state.fields[id] || '');
      const opts = options.map(([v,l]) =>
        `<option value="${escHtml(v)}"${current === String(v) ? ' selected' : ''}>${escHtml(l)}</option>`
      ).join('');
      return `<div class="s-select-wrap">
        <select class="s-select" id="${id}" ${disabled ? 'disabled' : ''}>
          <option value="">${placeholder}</option>${opts}
        </select>
      </div>`;
    };

    return `
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>', 'Residential Location')}
        <div class="s-grid">
          ${field('country','Country of residence',
            dependentSelect('countryId', countryOptions, 'Select country'))}

          ${field('countyId','County / Region',
            dependentSelect('countyId', countyOptions, 'Select county', !selectedCountryId),
            true, 'County is filtered by the selected country')}

          ${field('cityId','Town / City',
            dependentSelect('cityId', cityOptions, 'Select town / city', !selectedCountyId),
            true, 'Town / city is filtered by the selected county')}

          ${field('districtId','District / Ward',
            dependentSelect('districtId', districtOptions, 'Select district / ward', !selectedCityId),
            false, 'Optional; filtered by the selected town / city')}

          ${field('postalCode','Postal code', input('postalCode','text','e.g. 00100'), false)}
        </div>

        <div class="s-hint" style="margin-top:0.75rem;">
          Selected location: <strong id="location-summary">${escHtml(
            [selectedCountryName, selectedCountyName, selectedCityName].filter(Boolean).join(' → ')
          ) || 'Select your location above'}</strong>
        </div>
      </div>

      ${field('postalAddress','Postal address',
        input('postalAddress','text','e.g. P.O. Box 12345-00100 Nairobi'),
        true, 'As used in official correspondence')}

      ${field('physicalAddress','Physical / residential address',
        `<textarea class="s-textarea" id="physicalAddress" rows="2" placeholder="Building, road, estate">${escHtml(state.fields.physicalAddress||'')}</textarea>`,
        true)}

      ${field('nearestBranch','Nearest Fortune SACCO branch',
        select('nearestBranch', branches),
        true, 'Select the branch most convenient to you')}`;
  }
  function stepEmployment() {
    const noEmployer = ['Casual / Contract','Retired'].includes(state.fields.employmentStatus);
    return `
      ${field('employmentStatus','Occupation', select('employmentStatus',[
        ['Employed','Employed'],
        ['Retired','Retired'],
        ['Self Employed/ Business Owner','Self Employed / Business Owner'],
        ['Farmer','Farmer'],
        ['Engineer','Engineer'],
        ['Banker','Banker'],
        ['Doctor','Doctor'],
        ['Casual / Contract','Casual / Contract'],
        ['Teacher','Teacher'],
        ['IT Technician','IT Technician'],
        ['Others','Others'],
      ]))}
      ${field('employerName','Employer / business name', input('employerName','text','e.g. Kenya Revenue Authority'), !noEmployer)}
      ${field('employerPhone','Employer / business phone', input('employerPhone','tel','e.g. 0712345678'), false, 'Optional — no validation is performed on this number')}
      ${field('workAddress','Work address', `<textarea class="s-textarea" id="workAddress" rows="2" placeholder="Building, street, town">${escHtml(state.fields.workAddress||'')}</textarea>`, !noEmployer)}
      ${field('grossIncome','Approximate monthly income (KES)', input('grossIncome','number','e.g. 50000'), false, 'Used for loan eligibility — treated with strict confidentiality')}`;
  }

  function stepProducts() {
    const mandatoryProducts = [
      ['share-capital', 'Share Capital', 'Your member share deposit account. Share capital is mandatory for every Fortune SACCO member.', '🏦 Mandatory'],
      ['mwelekeo', 'Mwelekeo Account', 'Your default member savings account. Every member is enrolled automatically.', '💚 Mandatory'],
    ];
    const optionalProducts = [
      ['jiinue', 'Jiinue Savings Account', 'Our flagship savings account with competitive interest rates and flexible access to your funds.', '🏦 Savings Account'],
      ['thamani-junior', 'Thamani Junior Account', 'A savings account for children and young members, with lower opening requirements.', '🌱 Junior Account'],
      ['fixed', 'Fixed Deposit Account', 'Lock in funds for 3–24 months and earn a higher fixed interest rate.', '🔒 Fixed Deposit'],
      ['flexi', 'Flexi Account', 'Save and withdraw flexibly while earning interest on your balance.', '💧 Flexible Account'],
      ['business', 'Business Savings', 'Keep your business savings separate from personal funds with dedicated statements.', '💼 Business Account'],
      ['premium', 'Premium Savings', 'A higher-yield savings option for members with larger deposits.', '⭐ Premium Account'],
    ];
    const chosen = Array.isArray(state.selectedProducts) ? state.selectedProducts : [];
    const mandatoryCard = ([id, name, desc, badge]) => `
      <div class="s-check-card selected" data-mandatory-product="${id}" role="checkbox" aria-checked="true" aria-disabled="true" style="cursor:default;">
        <div class="s-check-icon">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <div class="s-check-body">
          <div class="s-check-title">${name}</div>
          <div class="s-check-desc">${desc}</div>
          <span class="s-paybill-tag" style="margin-top:6px;">${badge}</span>
        </div>
      </div>`;
    const optionalCard = ([id, name, desc, badge]) => {
      const sel = chosen.includes(id);
      return `
        <div class="s-check-card${sel ? ' selected' : ''}" data-product="${id}" role="checkbox" aria-checked="${sel}" tabindex="0">
          <div class="s-check-icon">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div class="s-check-body">
            <div class="s-check-title">${name}</div>
            <div class="s-check-desc">${desc}</div>
            <span class="s-paybill-tag" style="margin-top:6px;">${badge}</span>
          </div>
        </div>`;
    };
    const weekly = state.standingOrder.frequency === 'Weekly';
    const weekdays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
      .map(d => `<option value="${d}"${state.standingOrder.weekday===d?' selected':''}>${d}</option>`).join('');
    const monthdays = Array.from({ length: 31 }, (_, i) => String(i + 1))
      .map(d => `<option value="${d}"${String(state.standingOrder.monthday)===d?' selected':''}>${d}</option>`).join('');

    const shareCount = parseInt(state.fields.shareCount || String(Config.minShares), 10) || Config.minShares;
    const shareValue = shareCount * Config.sharesCost;
    return `
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>', 'Mandatory Accounts')}
        <p style="font-size:0.83rem;color:var(--s-slate);margin-bottom:0.75rem;">These products are opened automatically when your membership is created and cannot be removed.</p>
        <div style="display:flex;flex-direction:column;gap:0.75rem;" id="mandatory-product-cards">
          ${mandatoryProducts.map(mandatoryCard).join('')}
        </div>
      </div>
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>', 'Optional Products')}
        <p style="font-size:0.83rem;color:var(--s-slate);margin-bottom:0.75rem;">Select any additional products you would like to open. This is optional — you can add more after joining.</p>
        <div style="display:flex;flex-direction:column;gap:0.75rem;" id="product-cards">
          ${optionalProducts.map(optionalCard).join('')}
        </div>
      </div>
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>', 'Initial Share Purchase')}
        <p style="font-size:0.83rem;color:var(--s-slate);margin-bottom:0.75rem;">Each share is KES ${Config.sharesCost}. Minimum 5 shares. You may purchase more shares at any time after joining.</p>
        <div class="s-grid">
          ${field('shareCount','Number of shares to purchase', `<input class="s-input" type="number" id="shareCount" min="${Config.minShares}" value="${escHtml(String(state.fields.shareCount||Config.minShares))}" placeholder="${Config.minShares}">`)}
          <div class="s-field">
            <label class="s-label">Share value</label>
            <input class="s-input" type="text" id="shareValue" value="KES ${shareValue.toLocaleString()}" readonly>
          </div>
        </div>
      </div>
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>', 'Standing Order (Optional)')}
        <div class="s-check-card${state.standingOrder.enabled ? ' selected' : ''}" id="standing-toggle" role="checkbox" aria-checked="${state.standingOrder.enabled}" tabindex="0">
          <div class="s-check-icon">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div class="s-check-body">
            <div class="s-check-title">Set up a Standing Order</div>
            <div class="s-check-desc">Automatically transfer a fixed amount to your SACCO account on a schedule you choose. You can update or cancel this at any time.</div>
          </div>
        </div>
        <div id="standing-fields" style="display:${state.standingOrder.enabled ? 'block' : 'none'};margin-top:0.75rem;">
          <div class="s-grid">
            <div class="s-field">
              <label class="s-label" for="soAmount">Deduction amount (KES) <span class="s-required">*</span></label>
              <input class="s-input" type="number" id="soAmount" value="${escHtml(state.standingOrder.amount||'')}" placeholder="e.g. 2000" min="500">
            </div>
            <div class="s-field">
              <label class="s-label" for="soFrequency">Frequency</label>
              <div class="s-select-wrap">
                <select class="s-select" id="soFrequency">
                  <option value="Weekly"${state.standingOrder.frequency==='Weekly'?' selected':''}>Weekly</option>
                  <option value="Monthly"${state.standingOrder.frequency==='Monthly'?' selected':''}>Monthly</option>
                  <option value="Quarterly"${state.standingOrder.frequency==='Quarterly'?' selected':''}>Quarterly</option>
                </select>
              </div>
            </div>
          </div>
          <div class="s-grid" style="margin-top:0.75rem;">
            <div class="s-field" id="so-weekday-field" style="display:${weekly ? 'block' : 'none'};">
              <label class="s-label" for="soWeekday">Deduction day of week</label>
              <div class="s-select-wrap"><select class="s-select" id="soWeekday">${weekdays}</select></div>
            </div>
            <div class="s-field" id="so-monthday-field" style="display:${weekly ? 'none' : 'block'};">
              <label class="s-label" for="soMonthday">Deduction day of month</label>
              <div class="s-select-wrap"><select class="s-select" id="soMonthday">${monthdays}</select></div>
            </div>
          </div>
          <div class="s-standing-note">💡 Weekly standing orders are deducted on your chosen weekday. Monthly and quarterly standing orders are deducted on your chosen day of the month. The amount is remitted to Fortune SACCO Paybill <strong>852648</strong> and you will receive an SMS confirmation.</div>
          ${state.errors.standingOrder ? `<p style="color:var(--s-error);font-size:0.8rem;margin:6px 0 4px;">⚠ ${escHtml(state.errors.standingOrder)}</p>` : ''}
          ${state.errors.standingOrderDay ? `<p style="color:var(--s-error);font-size:0.8rem;margin:6px 0 4px;">⚠ ${escHtml(state.errors.standingOrderDay)}</p>` : ''}
        </div>
      </div>`;
  }

  function stepServices() {
    function serviceCard(key, icon, name, desc) {
      const unavailable = (key === 'mobileBanking' && !/^(07|01)\d{8}$/.test((state.fields.phone||'').trim()))
        || (key === 'internetBanking' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((state.fields.email||'').trim()));
      if (unavailable) state.services[key] = false;
      const sel = state.services[key];
      if (unavailable) desc += ' Add a valid ' + (key === 'mobileBanking' ? 'mobile number' : 'email address') + ' under Personal Details to enable this service.';
      return `
        <div class="s-check-card${sel ? ' selected' : ''}" data-service="${key}" role="checkbox" aria-checked="${sel}" aria-disabled="${unavailable}" style="${unavailable ? 'opacity:.65;cursor:not-allowed;' : ''}" tabindex="0">
          <div class="s-check-icon">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div class="s-check-body">
            <div class="s-check-title">${icon} ${name}</div>
            <div class="s-check-desc">${desc}</div>
          </div>
        </div>`;
    }
    const pb = state.paybillDetails;
    return `
      <div class="s-section">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>', 'Digital Banking Services')}
        <div style="display:flex;flex-direction:column;gap:0.75rem;" id="service-cards">
          ${serviceCard('internetBanking','🌐','Internet Banking','Access your SACCO account via the web portal. View statements, transfer funds, and manage loans 24/7.')}
          ${serviceCard('mobileBanking', '📱','Mobile Banking App','Full account management via our mobile app (iOS &amp; Android). Includes push notifications for transactions.')}
          ${serviceCard('paybill',       '💼','Business Paybill','Register a Paybill number for your business to accept customer payments directly into your SACCO account.')}
        </div>
      </div>

      <div id="paybill-section" style="display:${state.services.paybill ? 'block' : 'none'};">
        <div class="s-section">
          ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>', 'Business Paybill Details')}
          <div class="s-grid">
            <!--div class="s-field${state.errors.paybillNumber ? ' error' : ''}"-->
			<div class="s-field>
              <label class="s-label" for="paybillNumber">Paybill number <span class="s-required">*</span></label>
              <span class="s-hint">Sacco paybill</span>
              <!--input class="s-input" type="text" id="paybillNumber" value="${escHtml(pb.number||'')}" placeholder="e.g. 852648"-->
			   <input class="s-input" type="text" id="paybillNumber" value="${escHtml(pb.number||'852648')}" placeholder="e.g. 852648" readonly>
              <span class="s-err">${state.errors.paybillNumber||'852648'}</span>
            </div>
            <div class="s-field${state.errors.paybillBusinessName ? ' error' : ''}">
              <label class="s-label" for="paybillBusinessName">Business / trading name <span class="s-required">*</span></label>
              <input class="s-input" type="text" id="paybillBusinessName" value="${escHtml(pb.businessName||'')}" placeholder="e.g. Kariuki Enterprises">
              <span class="s-err">${state.errors.paybillBusinessName||''}</span>
            </div>
          </div>
          <div class="s-grid">
            <div class="s-field${state.errors.paybillAlertPhone ? ' error' : ''}">
              <label class="s-label" for="paybillAlertPhone">Primary alert number <span class="s-required">*</span></label>
              <span class="s-hint">Receives SMS on every transaction</span>
              <input class="s-input" type="tel" id="paybillAlertPhone" value="${escHtml(pb.alertPhone||'')}" placeholder="07XXXXXXXX">
              <span class="s-err">${state.errors.paybillAlertPhone||''}</span>
            </div>
            <div class="s-field">
              <label class="s-label" for="paybillAlertPhone2">Secondary alert number <span class="s-optional">(optional)</span></label>
              <span class="s-hint">Backup recipient for transaction alerts</span>
              <input class="s-input" type="tel" id="paybillAlertPhone2" value="${escHtml(pb.alertPhone2||'')}" placeholder="07XXXXXXXX">
            </div>
          </div>
          <div style="background:var(--s-green-faint);border:1px solid var(--s-green-pale);border-radius:var(--s-r-md);padding:0.9rem 1rem;font-size:0.8rem;color:var(--s-green-dark);margin-top:0.5rem;">
            ✅ All transactions through your paybill will be reconciled into your Fortune SACCO account. You'll receive real-time SMS alerts on every transaction.
          </div>
        </div>
      </div>`;
  }

  function wireReferral() {
    const number = document.getElementById('referralStaffNo');
    const name = document.getElementById('referralName');
    const status = document.getElementById('s-referrer-status');
    const button = document.getElementById('s-referrer-lookup');
    name.readOnly = true; number.inputMode = 'numeric';
    const clear = () => { state.referrerVerifiedNumber = null; state.fields.referralName = ''; name.value = ''; status.textContent = ''; };
    number.addEventListener('input', clear);
    let sequence = 0;
    const lookup = async () => {
      const n = number.value.trim();
      const requestId = ++sequence;
      clear();
      if (!n) return;
      if (!/^[0-9]{1,20}$/.test(n)) {status.textContent = 'Enter a numeric member number.'; return;}
      button.disabled = true; status.textContent = 'Looking up member…';
      try {
        const response = await Api.referrer(n);
        if (requestId !== sequence || number.value.trim() !== n || !number.isConnected) return;
        const data = response.data || response;
        if (!data.name) throw new Error('No referrer name returned.');
        state.fields.referralName = data.name; name.value = data.name;
        state.referrerVerifiedNumber = n; status.textContent = 'Referrer confirmed.';
      } catch (e) {if (requestId === sequence && number.value.trim() === n) status.textContent = e.message || 'Lookup failed. Please retry.';}
      finally {if (requestId === sequence) button.disabled = false;}
    };
    number.addEventListener('blur', lookup); button.addEventListener('click', lookup);
    if (number.value.trim()) lookup();
  }
  function stepReferral() {
    return `
      <p style="font-size:0.85rem;color:var(--s-slate);margin-bottom:1.25rem;line-height:1.6;">
        If an existing Fortune SACCO member referred you, enter their details below. This step is completely optional.
      </p>
      ${field('referralStaffNo','Staff / member number', input('referralStaffNo','text','Enter member number'), false)}
      ${field('referralName','Referrer full name', input('referralName','text','Name supplied by SACCO'), false)}<button type="button" id="s-referrer-lookup" class="s-btn s-btn-ghost">Look up member</button><p id="s-referrer-status" role="status" aria-live="polite"></p>`;
  }

  function stepNominees() {
    ensureNominees();
    const list = Array.isArray(state.nominees) && state.nominees.length ? state.nominees : [{ name:'', relationship:'', phone:'', idNumber:'', under18:false, allocation:100 }];
    const allocErr = state.errors['nomAllocation'] || '';
    const nomineeErr = state.errors['nominees'] || '';

    const cards = list.map((n, i) => {
      const relOpts = [['Spouse','Spouse'],['Child','Child'],['Parent','Parent'],['Sibling','Sibling'],['Other','Other']]
        .map(([v,l]) => `<option value="${v}"${n.relationship === v ? ' selected' : ''}>${l}</option>`).join('');
      return `
        <div class="s-nominee-card" data-nominee-card="${i}" style="border:1.5px solid var(--s-border);border-radius:var(--s-r-lg);padding:1rem;margin-bottom:1rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
            <strong style="color:var(--s-navy);font-size:0.9rem;">Nominee ${i + 1}${n.under18 ? ' — Minor (under 18)' : ''}</strong>
            ${list.length > 1 ? `<button type="button" class="s-btn s-btn-ghost s-remove-nominee" data-index="${i}" style="padding:0.3rem 0.6rem;font-size:0.78rem;">✕ Remove</button>` : ''}
          </div>
          ${field(`nom-${i}-name`, 'Full legal name', `<input class="s-input" type="text" maxlength="100" id="nom-${i}-name" value="${escHtml(n.name || '')}" placeholder="e.g. Mary Wanjiku Kariuki">`)}
          <div class="s-grid">
            ${field(`nom-${i}-rel`, 'Relationship', `<div class="s-select-wrap"><select class="s-select" id="nom-${i}-rel"><option value="">Select…</option>${relOpts}</select></div>`)}
            ${field(`nom-${i}-alloc`, 'Allocation (%)', `<input class="s-input" type="number" id="nom-${i}-alloc" min="1" max="100" step="any" value="${escHtml(String(n.allocation != null ? n.allocation : ''))}" placeholder="0">`)}
          </div>
          <div class="s-grid">
            ${field(`nom-${i}-phone`, 'Nominee phone', `<input class="s-input" type="tel" id="nom-${i}-phone" value="${escHtml(n.phone || '')}" placeholder="07XXXXXXXX" autocomplete="off">`, !n.under18, n.under18 ? 'Optional for a minor' : 'Required for nominees aged 18+')}
            ${field(`nom-${i}-id`, 'Nominee ID number (optional)', `<input class="s-input" type="text" inputmode="numeric" maxlength="20" id="nom-${i}-id" value="${escHtml(n.idNumber || '')}" placeholder="e.g. 12345678">`, false, 'Optional — no validation is performed')}
          </div>
          <label style="font-size:0.8rem;display:flex;gap:8px;align-items:center;margin-top:0.5rem;cursor:pointer;color:var(--s-slate);">
            <input type="checkbox" id="nom-${i}-under18" ${n.under18 ? 'checked' : ''}> <span>Nominee is under 18 (minor) — phone is not required</span>
          </label>
        </div>`;
    }).join('');

    return `
      <p style="font-size:0.85rem;color:var(--s-slate);margin-bottom:1.25rem;line-height:1.6;">
        Your nominees will receive your SACCO benefits in the event of your passing. You can add up to several nominees and split the benefit percentage between them. The nominee National ID number is optional and is not validated.
      </p>
      <div id="nominee-cards">${cards}</div>
      ${nomineeErr ? `<p style="color:var(--s-error);font-size:0.8rem;margin:6px 0 4px;">⚠ ${escHtml(nomineeErr)}</p>` : ''}
      ${allocErr ? `<p style="color:var(--s-error);font-size:0.8rem;margin:6px 0 4px;">⚠ ${escHtml(allocErr)}</p>` : ''}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;">
        <button type="button" class="s-btn s-btn-ghost" id="add-nominee-btn" style="font-size:0.85rem;">＋ Add another nominee</button>
        <div id="nom-total" style="font-size:0.82rem;color:var(--s-slate);"></div>
      </div>`;
  }

  function stepDocuments() {
    function fileField(id, label, hint, required = true, allowDraw = false) {
      const err = state.errors[id] || '';
      const chosen = state.fileNames[id] || '';
      const file = state.files[id];
      const preview = state.filePreviews[id] || '';
      const isImage = !!file && /^image\//i.test(file.type);
      const isPdf = !!file && file.type === 'application/pdf';
      const previewHtml = isImage && preview
        ? `<div class="s-file-preview visible" id="${id}-preview"><img src="${preview}" alt="${escHtml(label)} preview"></div>`
        : isPdf
          ? `<div class="s-file-preview pdf visible" id="${id}-preview"><strong>PDF selected</strong><span>${escHtml(file.name)}</span></div>`
          : `<div class="s-file-empty" id="${id}-empty">${required ? 'No document selected' : 'Optional — no signature selected'}</div><div class="s-file-preview" id="${id}-preview"></div>`;
      return `
        <div class="s-field${err ? ' error' : ''}" data-field="${id}" style="margin-bottom:0;">
          <label class="s-label">${label} ${required ? '<span class="s-required">*</span>' : '<span class="s-file-optional">(Optional)</span>'}</label>
          <div class="s-file-box">
            ${previewHtml}
            <div class="s-file-actions">
              <span class="s-file-name${chosen ? ' visible' : ''}" id="${id}-name">${chosen ? '✓ ' + escHtml(chosen) : hint}</span>
              <label class="s-file-upload-btn" for="${id}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                ${chosen ? 'Change' : 'Upload file'}
              </label>
              <label class="s-file-upload-btn" for="${id}-camera" style="background:var(--s-green);border-color:var(--s-green);">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                Take photo
              </label>
              ${allowDraw ? `<button type="button" class="s-file-upload-btn" id="${id}-draw-btn" style="background:var(--s-navy);border-color:var(--s-navy);" aria-controls="${id}-draw-panel" aria-expanded="false">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
                Draw
              </button>` : ''}
            </div>
          </div>
          <input type="file" class="s-file-input" id="${id}" accept="${id === 'idBack' ? '.jpg,.jpeg,.png,.pdf' : '.jpg,.jpeg,.png'}">
          <input type="file" class="s-file-input" id="${id}-camera" accept="image/*" capture="environment" style="display:none;">
          ${allowDraw ? `<div id="${id}-draw-panel" style="display:none;margin-top:0.75rem;border:1.5px dashed var(--s-border);border-radius:var(--s-r-md);padding:0.75rem;background:#fff;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:0.5rem;">
              <strong style="font-size:0.82rem;color:var(--s-navy);">Draw your signature</strong>
              <button type="button" id="${id}-draw-clear" class="s-btn s-btn-ghost" style="padding:0.3rem 0.6rem;font-size:0.75rem;">Clear</button>
            </div>
            <canvas id="${id}-canvas" width="600" height="180" style="display:block;width:100%;height:180px;border:1px solid var(--s-border);border-radius:6px;touch-action:none;cursor:crosshair;background:#fff;"></canvas>
            <div style="display:flex;gap:8px;margin-top:0.6rem;">
              <button type="button" id="${id}-draw-save" class="s-btn s-btn-primary" style="flex:1;">Use this signature</button>
              <button type="button" id="${id}-draw-cancel" class="s-btn s-btn-ghost">Cancel</button>
            </div>
            <p style="font-size:0.72rem;color:var(--s-slate);margin-top:0.4rem;">Sign inside the box with your mouse, stylus or finger.</p>
          </div>` : ''}
          <span class="s-err" role="alert">${err}</span>
        </div>`;
    }
    const ocrStatusHtml = (() => {
      const ext = state.ocrExtracted || {};
      const normalize = s => String(s||'').replace(/[^0-9]/g,'');
      const idMatches = normalize(ext.idNumber) === normalize(state.fields.idNumber);
      if (state.ocrBusy) {
        return `<div class="s-iprs-checking" style="margin-top:1rem;"><div class="s-spin-sm"></div> Reading your ID and cross-checking with your details…</div>`;
      }
      if (state.ocrMatches === true) {
        return `<span class="s-iprs-badge verified" style="margin-top:1rem;">✓ ID scan matches the details you entered</span>`;
      }
      if (state.ocrMatches === false) {
        if (!state.ocrExtracted) {
          return `<div style="margin-top:1rem;background:var(--s-error-bg);border:1px solid var(--s-error);border-radius:var(--s-r-md);padding:0.9rem 1rem;font-size:0.82rem;color:var(--s-error);">
          <strong>We couldn't verify the saved ID scan.</strong> Re-upload the front of your National ID or retry the check.
        </div>`;
        }
        return `<div style="margin-top:1rem;background:var(--s-error-bg);border:1px solid var(--s-error);border-radius:var(--s-r-md);padding:0.9rem 1rem;font-size:0.82rem;color:var(--s-error);">
          <strong>Your ID scan doesn't fully match the details you entered.</strong> We read: Name <em>${escHtml(ext.fullNameGuess||'—')}</em>,
          ID <em>${escHtml(ext.idNumber||'—')}</em>, DOB <em>${escHtml(ext.dateOfBirth||'—')}</em>. Please check your details on the Personal step.
        </div>`;
      }
      if (state.ocrExtracted && state.ocrMatches === true && idMatches) {
        return `<span class="s-iprs-badge verified" style="margin-top:1rem;">✓ ID read successfully (${escHtml(ext.fullNameGuess||'')})</span>`;
      }
      return '';
    })();

    const livenessHtml = (() => {
      if (state.selfieCaptured && !state.livenessVerified) {
        return '<p class="s-verified-badge">Selfie captured — manual identity review required.</p>';
      }
      if (state.livenessVerified) {
        return `<div style="margin-top:1.5rem;background:var(--s-green-pale);border:1px solid var(--s-green);border-radius:var(--s-r-lg);padding:1rem 1.25rem;">
          <span class="s-verified-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Face verified</span>
          ${state.livenessScore != null ? `<span style="font-size:0.82rem;color:var(--s-green-dark);margin-left:8px;">Face match score: ${Number(state.livenessScore).toFixed(3)}</span>` : ''}
        </div>`;
      }
      return `
        <div id="s-liveness-card" style="margin-top:1.5rem;border:1.5px solid var(--s-border);border-radius:var(--s-r-lg);padding:1.25rem;">
          <div class="s-section-title" style="margin-bottom:0.75rem;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg> Liveness &amp; Face Check</div>
          <p style="font-size:0.8rem;color:var(--s-slate);margin-bottom:0.75rem;">Position your face in view of the camera and follow the challenge. Use good light, remove sunglasses and keep your whole face visible. Follow one action at a time until the countdown finishes.</p>
          <div id="s-liveness-content"><p style="font-size:0.8rem;color:var(--s-slate);">Upload a passport photo above, then start the liveness check.</p></div>
          
          ${state.faceModelsError ? `<p style="color:var(--s-error);font-size:0.78rem;margin-top:0.5rem;">⚠ ${escHtml(state.faceModelsError)}</p>` : ''}
          ${state.errors.liveness ? `<p style="color:var(--s-error);font-size:0.78rem;margin-top:0.5rem;">${escHtml(state.errors.liveness)}</p>` : ''}
          <button type="button" class="s-btn s-btn-primary" id="s-liveness-start" style="margin-top:0.75rem;width:100%;" disabled>Start liveness check</button>
        </div>`;
    })();

    return `
      <p style="font-size:0.83rem;color:var(--s-slate);margin-bottom:1.25rem;">Upload clear, well-lit copies. National ID, passport and your signature are required. Image files are previewed immediately after selection.</p>
      <div class="s-grid" style="gap:1rem;">
        ${fileField('idFront','National ID — front','Upright JPG or PNG · max 5 MB')}
        ${fileField('idBack', 'National ID — back', 'JPG, PNG or PDF · max 5 MB')}
      </div>
      <div id="s-ocr-status">${ocrStatusHtml}</div>
      <div class="s-grid" style="gap:1rem;margin-top:1rem;">
        ${fileField('passport','Passport photo','Clear front-facing photo · JPG or PNG · max 5 MB')}
        ${fileField('signature','Signature','Upload, take a photo, or draw · JPG/PNG · max 5 MB', true, true)}
      </div>
      <div id="s-liveness-wrap">${livenessHtml}</div>`;
  }

  function stepPayment() {
    const shares    = parseInt(state.fields.shareCount || String(Config.minShares), 10) || Config.minShares;
    const shareVal  = shares * Config.sharesCost;
    const total     = Config.registrationFee + Config.sharesDeposit + shareVal;

    // Default the payment number to the verified mobile number from Step 1.
    // The applicant can edit this on the payment step if they want the STK Push
    // sent to a different mobile number.
    if (!state.fields.paymentPhone) state.fields.paymentPhone = state.fields.phone || '';
    const paymentPhone = state.fields.paymentPhone || state.fields.phone || '';

    if (state.paymentStatus === 'COMPLETED') {
      const paid = Number(state.paymentAmount);
      const paidLine = Number.isFinite(paid) && paid > 0
        ? `<p>Amount paid: <strong>KES ${paid.toLocaleString()}</strong></p>` : '';
      return `<div class="s-pay-summary" role="status"><h3>Payment received</h3>
        <p>We have your payment reference. Do not make another payment.</p>
        ${paidLine}
        <p>Application reference: <strong>${escHtml(state.appRef)}</strong></p>
        <p>M-Pesa receipt: <strong>${escHtml(state.mpesaReceiptNumber || 'Awaiting confirmation')}</strong></p>
        <p>${escHtml(state.submissionMessage || 'Select Retry application submission to confirm payment with the server and submit your application.')}</p></div>`;
    }
    // store computed total for finalSubmit
    state._computedPaymentTotal = total;
    return `
      <div class="s-pay-summary">
        <div class="s-pay-row"><span>Registration fee</span><span>KES ${Config.registrationFee.toLocaleString()}</span></div>
        <div class="s-pay-row"><span>Initial shares deposit</span><span>KES ${Config.sharesDeposit.toLocaleString()}</span></div>
        <div class="s-pay-row"><span>Share purchase (${shares} × KES ${Config.sharesCost})</span><span>KES ${shareVal.toLocaleString()}</span></div>
        <div class="s-pay-row total"><span>Total payable</span><span>KES ${total.toLocaleString()}</span></div>
      </div>

      <div class="s-section" style="margin-top:1rem;">
        ${sectionTitle('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h.01M11 8h6M7 12h10M7 16h6"/></svg>', 'Payment Mobile Number')}
        <p style="font-size:0.83rem;color:var(--s-slate);margin-bottom:0.75rem;line-height:1.55;">
          The verified number from Step 1 is used by default. If you want the M-Pesa payment prompt sent to a different number, enter it below.
        </p>
        ${field('paymentPhone','Mobile number for M-Pesa payment',
          `<input class="s-input" type="tel" id="paymentPhone" value="${escHtml(paymentPhone)}" placeholder="07XXXXXXXX" maxlength="10" inputmode="numeric" autocomplete="tel">`,
          false, 'Leave the verified number unchanged to use it for payment')}
      </div>

      <p class="s-label" style="margin-bottom:0.75rem;">Payment method</p>
      <div class="s-mpesa-option selected">
        <div class="s-mpesa-logo">M-P</div>
        <div>
          <div style="font-weight:600;font-size:0.9rem;color:var(--s-navy);">M-Pesa STK Push</div>
          <div style="font-size:0.8rem;color:var(--s-slate);">Charged to ${escHtml(paymentPhone || '—')}</div>
        </div>
        <svg style="margin-left:auto;color:var(--s-green);" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <p style="font-size:0.78rem;color:var(--s-slate);margin-top:0.75rem;">Tapping "Pay KES ${total.toLocaleString()}" sends an M-Pesa PIN prompt to the selected payment number. Do not leave this page until payment is confirmed.</p>`;
  }

  /* ── Stepper ── */
  function renderStepper() {
    const root = document.getElementById('s-stepper');
    if (!root) return;

    // The success screen hides the stepper. Every normal step render restores it.
    root.style.display = 'flex';

    let currentStep = Number(state.step);
    if (!Number.isInteger(currentStep) || currentStep < 1 || currentStep > Config.steps.length) {
      currentStep = 1;
      state.step = state.currentStep = 1;
    }

    const cfg = Config.steps.find(x => x.id === currentStep) || Config.steps[0];
    const pct = Math.round((currentStep / Config.steps.length) * 100);
    root.innerHTML = `<div class="s-progress-text">Step ${currentStep}/${Config.steps.length} : ${cfg.title}</div>
      <div class="s-progress-bar" role="progressbar" aria-valuenow="${currentStep}" aria-valuemin="1" aria-valuemax="${Config.steps.length}"><div class="s-progress-fill" style="width:${pct}%"></div></div>`;
  }

  /* ── Render step ── */
  function renderStep() {
    let currentStep = Number(state.step);
    if (!Number.isInteger(currentStep) || currentStep < 1 || currentStep > Config.steps.length) {
      currentStep = 1;
      state.step = state.currentStep = 1;
    }

    // Keep the progress indicator synchronized with the page being rendered.
    renderStepper();
    Store.markStepStarted(state.step);

    const cfg = Config.steps.find(s => s.id === state.step);
    if (!cfg) return;
    document.getElementById('s-eyebrow').textContent = `Step ${state.step} of ${Config.steps.length} — ${cfg.eyebrow}`;
    document.getElementById('s-title').textContent   = cfg.title;
    const body = document.getElementById('s-body');
    const fns  = { 1:stepIdentity, 2:stepConsent, 3:stepPersonal, 4:stepAddress,
                   5:stepEmployment, 6:stepProducts, 7:stepServices, 8:stepReferral,
                   9:stepNominees, 10:stepDocuments, 11:stepPayment };
    body.innerHTML = (fns[state.step] || (() => ''))();

    // Repopulate text fields
    Object.keys(state.fields).forEach(id => {
      const el = document.getElementById(id);
      if (el && el.type !== 'file' &&
          !['country','county','town','district'].includes(id)) {
        el.value = state.fields[id] || '';
      }
    });

    // Wire step-specific interactions
    if (state.step === 1) wireIdentity();
    if (state.step === 2) wireConsent();
    if (state.step === 3) wireIprs();
    if (state.step === 4) wireAddress();
    if (state.step === 5) wireEmployment();
    if (state.step === 6) wireProducts();
    if (state.step === 7) wireServices();
    if (state.step === 8) wireReferral();
    if (state.step === 9) wireNominees();
    if (state.step === 10) wireFiles();

    // Share count live update
    const shareCountEl = document.getElementById('shareCount');
    if (shareCountEl) {
      shareCountEl.addEventListener('input', () => {
        const n = parseInt(shareCountEl.value, 10);
        state.fields.shareCount = shareCountEl.value;
        const valEl = document.getElementById('shareValue');
        if (valEl) valEl.value = Number.isInteger(n) && n >= Config.minShares ? `KES ${(n * Config.sharesCost).toLocaleString()}` : 'Minimum 5 shares';
      });
    }

    document.getElementById('s-back-btn').style.display = state.step > 1 ? 'inline-flex' : 'none';
    const next    = document.getElementById('s-next-btn');
    const isLast  = state.step === Config.steps.length;
    const total   = state._computedPaymentTotal || (Config.registrationFee + Config.sharesDeposit);
    let label     = 'Continue →';
    if (state.loading)                                       label = '<span class="s-spin"></span> Processing…';
    else if (isLast) label = state.paymentStatus === 'COMPLETED' ? 'Retry application submission →' : (state.checkoutRequestId ? 'Check existing payment →' : `Pay KES ${total.toLocaleString()} →`);
    else if (state.step === 1 && !state.verified) {
      const sent = state.channel === 'email' ? state.emailOtpSent : state.otpSent;
      label = sent ? 'Verify code →' : 'Send OTP →';
    }
    next.innerHTML = label;
    next.disabled  = state.loading;
    document.getElementById('s-draft-btn').disabled = state.loading;
  }

  function wireNominees() {
    document.querySelectorAll('[data-nominee-card] input, [data-nominee-card] select').forEach(el => {
      ['input','change'].forEach(event => el.addEventListener(event, () => { collectNominees(); }));
    });
    const addBtn = document.getElementById('add-nominee-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        collectNominees();
        state.nominees.push({ name: '', relationship: '', phone: '', idNumber: '', under18: false, allocation: 0 });
        Store.saveDraft('NOMINEE_ADDED');
        renderStep();
      });
    }
    document.querySelectorAll('.s-remove-nominee').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.index);
        if (!Number.isInteger(idx)) return;
        collectNominees();
        state.nominees.splice(idx, 1);
        if (!state.nominees.length) state.nominees.push({ name: '', relationship: '', phone: '', idNumber: '', under18: false, allocation: 0 });
        Store.saveDraft('NOMINEE_REMOVED');
        renderStep();
      });
    });
    const updateTotal = () => {
      let sum = 0, count = 0;
      document.querySelectorAll('[data-nominee-card]').forEach((card, i) => {
        const a = parseFloat(card.querySelector(`#nom-${i}-alloc`)?.value);
        if (Number.isFinite(a)) { sum += a; count++; }
      });
      const t = document.getElementById('nom-total');
      if (t) {
        const ok = Math.abs(sum - 100) < 0.01;
        t.innerHTML = `Total allocation: <strong>${sum.toFixed(1)}%</strong> / 100% ${ok ? '✓' : `<span style="color:var(--s-error);">— must total exactly 100%</span>`}&nbsp;<span style="font-size:0.75rem;color:var(--s-slate);">${count} nominee${count === 1 ? '' : 's'}</span>`;
      }
    };
    document.querySelectorAll('[data-nominee-card] [id$="-alloc"]').forEach(el => el.addEventListener('input', updateTotal));
    updateTotal();
  }

  function wireIdentity() {
    document.getElementById('resume-application')?.addEventListener('change',e=>{state.resumeRequested=e.target.checked;});
    document.getElementById('resume-load')?.addEventListener('click',async()=>{
      try { await Recovery.restore(document.getElementById('resume-choice').value); }
      catch (_) { toast('We could not restore your application. Please retry.','error'); }
    });
    // Channel toggle (Phone / Email)
    document.querySelectorAll('.s-chan-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.channel === 'email' ? 'email' : 'phone';
        if (next === state.channel) return;
        harvestFields();
        state.channel = next;
        state.otpSent = false; state.emailOtpSent = false;
        state.errors = {};
        renderStep();
      });
    });

    // Phone OTP boxes
    const pInputs = [0,1,2,3,4,5].map(i => document.getElementById(`otp-${i}`)).filter(Boolean);
    if (pInputs.length) {
      pInputs.forEach((el, i) => {
        el.addEventListener('input', () => {
          el.value = el.value.replace(/\D/,'').slice(0,1);
          state.fields['otp'] = pInputs.map(x => x.value).join('');
          if (el.value && pInputs[i+1]) pInputs[i+1].focus();
        });
        el.addEventListener('keydown', e => { if (e.key==='Backspace' && !el.value && pInputs[i-1]) pInputs[i-1].focus(); });
      });
      let secs = 60;
      const countEl = document.getElementById('otp-countdown');
      const resendBtn = document.getElementById('otp-resend');
      const timer = setInterval(() => {
        secs--;
        if (countEl) countEl.textContent = secs + 's';
        if (secs <= 0) { clearInterval(timer); if (countEl?.closest) countEl.closest('#otp-timer')?.remove(); if (resendBtn) resendBtn.disabled = false; }
      }, 1000);
      if (resendBtn) resendBtn.addEventListener('click', async () => {
        resendBtn.disabled = true;
        try {
          const r = await Api.sendOtp(state.fields.phone, 'phone');
          state.otpReference = r.data?.otpReference ?? null;
          if (!state.otpReference) throw new Error('OTP could not be resent. No OTP reference was returned.');
          state.errors.phone = '';
          toast('OTP resent','success');
        } catch(err) {
          state.errors.phone = err?.message || 'We could not resend the OTP. Please try again.';
          toast(state.errors.phone,'error');
          resendBtn.disabled = false;
          renderStep();
        }
      });
    }

    // Email OTP boxes
    const eInputs = [0,1,2,3,4,5].map(i => document.getElementById(`eotp-${i}`)).filter(Boolean);
    if (eInputs.length) {
      eInputs.forEach((el, i) => {
        el.addEventListener('input', () => {
          el.value = el.value.replace(/\D/,'').slice(0,1);
          state.fields['emailOtp'] = eInputs.map(x => x.value).join('');
          if (el.value && eInputs[i+1]) eInputs[i+1].focus();
        });
        el.addEventListener('keydown', e => { if (e.key==='Backspace' && !el.value && eInputs[i-1]) eInputs[i-1].focus(); });
      });
      let secs = 60;
      const countEl = document.getElementById('eotp-countdown');
      const resendBtn = document.getElementById('eotp-resend');
      const timer = setInterval(() => {
        secs--;
        if (countEl) countEl.textContent = secs + 's';
        if (secs <= 0) { clearInterval(timer); if (countEl?.closest) countEl.closest('#eotp-timer')?.remove(); if (resendBtn) resendBtn.disabled = false; }
      }, 1000);
      if (resendBtn) resendBtn.addEventListener('click', async () => {
        resendBtn.disabled = true;
        try {
          const r = await Api.sendEmailOtp(state.fields.email);
          state.emailOtpReference = r.data?.otpReference ?? null;
          if (!state.emailOtpReference) throw new Error('OTP could not be resent. No OTP reference was returned.');
          state.errors.email = '';
          toast('OTP resent','success');
        } catch(err) {
          state.errors.email = err?.message || 'We could not resend the OTP. Please try again.';
          toast(state.errors.email,'error');
          resendBtn.disabled = false;
          renderStep();
        }
      });
    }
  }

  function wireConsent() {
    const cb  = document.getElementById('consentCheckbox');
    const tcb = document.getElementById('tcCheckbox');
    if (cb)  cb.addEventListener('change',  () => { state.consentGiven = cb.checked; });
    if (tcb) tcb.addEventListener('change', () => { state.tcAccepted   = tcb.checked; });
    const openBtn    = document.getElementById('open-tc-btn');
    const inlineLink = document.getElementById('tc-inline-link');
    const openModal  = () => document.getElementById('s-tc-modal').classList.add('open');
    if (openBtn)    openBtn.addEventListener('click',    openModal);
    if (inlineLink) inlineLink.addEventListener('click', openModal);
  }

  function wireIprs() {
    const runIdentityChecks = async () => {
      const idEl = document.getElementById('idNumber');
      if (!idEl) return false;

      harvestFields();

      const idNumber = idEl.value.trim();
      const dob = (document.getElementById('dob') || {}).value || state.fields.dob || '';
      const firstName = (document.getElementById('firstName') || {}).value || state.fields.firstName || '';
      const lastName = (document.getElementById('lastName') || {}).value || state.fields.lastName || '';
      const fingerprint = `${idNumber}|${dob}|${firstName.trim().toLowerCase()}|${lastName.trim().toLowerCase()}|${(state.fields.middleName || '').trim().toLowerCase()}`;

      // Do not repeat a completed verification for the same identity data.
      if (state.iprsVerifiedFingerprint === fingerprint &&
          state.idValidationStatus === 'verified' &&
          state.iprsStatus === 'verified') {
        return true;
      }

      state.memberExists = false;
      state.idValidationMessage = '';
      state.errors.idNumber = '';

      if (!/^\d{7,9}$/.test(idNumber)) {
        ++state.idValidationRequest;
        state.idValidationFingerprint = fingerprint;
        state.iprsVerifiedFingerprint = null; invalidateKyc();
        state.idValidationStatus = 'invalid';
        state.idValidationMessage = 'Please enter a valid 7–9 digit Kenyan National ID number.';
        state.iprsStatus = null;
        renderStep();
        return false;
      }

      // If the ID itself changed, previous IPRS verification is no longer valid.
      if (state.idValidationFingerprint !== fingerprint) {
        state.idValidationFingerprint = fingerprint;
        state.iprsVerifiedFingerprint = null; invalidateKyc();
        state.iprsStatus = null;
        invalidateKyc();
      }

      const requestNo = ++state.idValidationRequest;

      // -----------------------------------------------------------
      // 1. Check CBS/member existence FIRST.
      // -----------------------------------------------------------
      state.idValidationStatus = 'checking-cbs';
      state.idValidationMessage = 'Checking your ID number in our records…';
      renderStep();

      try {
        const mRes = await Api.checkMember(idNumber);
        if (requestNo !== state.idValidationRequest) return false;

        const exists = mRes.data?.exists === true || mRes.exists === true;

        if (exists) {
          state.memberExists = true;
          state.idValidationStatus = 'exists';
          state.idValidationMessage = 'ID number already exists in our records. Please contact support for further assistance.';
          state.iprsStatus = null;
          state.iprsVerifiedFingerprint = null; invalidateKyc();
          state.errors.idNumber = state.idValidationMessage;
          renderStep();
          return false;
        }
      } catch (err) {
        if (requestNo !== state.idValidationRequest) return false;

        console.error('[ID validation] CBS/member lookup failed:', err);
        state.idValidationStatus = 'error';
        state.idValidationMessage = 'We could not verify your ID number at this time. Please try again.';
        state.iprsStatus = null;
        state.iprsVerifiedFingerprint = null; invalidateKyc();
        state.errors.idNumber = state.idValidationMessage;
        renderStep();
        return false;
      }

      // CBS says the ID is new. Show that result immediately under the field.
      state.memberExists = false;
      state.idValidationStatus = 'awaiting-details';
      state.idValidationMessage = '';
      renderStep();

      // -----------------------------------------------------------
      // 2. IPRS check only after CBS/member check passes.
      // -----------------------------------------------------------
      if (!dob || !firstName || !lastName) {
        return false;
      }

      // Avoid paying for another IPRS call if the exact identity was
      // already successfully verified.
      if (state.iprsVerifiedFingerprint === fingerprint &&
          state.iprsStatus === 'verified') {
        state.idValidationStatus = 'verified';
        return true;
      }

      state.idValidationStatus = 'checking-iprs';
      state.iprsStatus = 'checking';
      state.idValidationMessage = 'Verifying your details with IPRS…';
      renderStep();

      try {
        const r = await Api.verifyIprs(
          idNumber,
          dob,
          [firstName, state.fields.middleName, lastName].filter(Boolean).join(' ').trim().replace(/\s+/g, ' ')
        );

        if (requestNo !== state.idValidationRequest) return false;

        const verified = r.data?.verified === true || r.verified === true;

        if (verified) {
          state.iprsStatus = 'verified';
          state.kycRenewalRequired=false;
          state.idValidationStatus = 'verified';
          state.idValidationMessage = '';
          state.iprsVerifiedFingerprint = fingerprint;
          state.errors.idNumber = '';
          renderStep();
          return true;
        }

        state.iprsStatus = 'failed';
        state.idValidationStatus = 'failed';
        state.idValidationMessage = 'We could not verify your ID details against the identity records. Please check your ID number, name and date of birth and try again.';
        state.iprsVerifiedFingerprint = null; invalidateKyc();
        state.errors.idNumber = state.idValidationMessage;
        renderStep();
        return false;

      } catch (err) {
        if (requestNo !== state.idValidationRequest) return false;

        console.error('[ID validation] IPRS verification failed:', err);
        state.iprsStatus = 'failed';
        state.idValidationStatus = 'error';
        state.idValidationMessage = 'We could not complete identity verification at this time. Please check your details and try again.';
        state.iprsVerifiedFingerprint = null; invalidateKyc();
        state.errors.idNumber = state.idValidationMessage;
        renderStep();
        return false;
      }
    };

    const idEl = document.getElementById('idNumber');
    if (!idEl) return;

    document.getElementById('s-iprs-renew')?.addEventListener('click',runIdentityChecks);
    idEl.addEventListener('blur', runIdentityChecks);

    // Name/DOB changes invalidate the previous IPRS result. We do not
    // immediately call IPRS on every field event; the blur triggers the
    // same guarded workflow, and the fingerprint prevents duplicate calls.
    ['firstName', 'middleName', 'lastName', 'dob'].forEach(fieldId => {
      const el = document.getElementById(fieldId);
      if (!el) return;

      el.addEventListener('blur', async () => {
        harvestFields();
        const idValue = (document.getElementById('idNumber') || {}).value || '';
        if (!/^\d{7,9}$/.test(idValue)) return;
        if (state.memberExists || state.idValidationStatus === 'exists') return;

        const dob = (document.getElementById('dob') || {}).value || state.fields.dob || '';
        const firstName = (document.getElementById('firstName') || {}).value || state.fields.firstName || '';
        const lastName = (document.getElementById('lastName') || {}).value || state.fields.lastName || '';
        const fingerprint = `${idValue.trim()}|${dob}|${firstName.trim().toLowerCase()}|${lastName.trim().toLowerCase()}|${(state.fields.middleName || '').trim().toLowerCase()}`;

        if (state.iprsVerifiedFingerprint === fingerprint && state.iprsStatus === 'verified') {
          state.idValidationStatus = 'verified';
          return;
        }

        // If the user changed identity data after a successful IPRS check,
        // the old result must no longer unlock the step.
        if (state.iprsVerifiedFingerprint && state.iprsVerifiedFingerprint !== fingerprint) {
          state.iprsVerifiedFingerprint = null; invalidateKyc();
          state.iprsStatus = null;
          state.idValidationStatus = 'awaiting-details';
          state.idValidationMessage = '';
        }

        if (firstName.trim() && lastName.trim() && dob) {
          await runIdentityChecks();
        }
      });
    });
  }

  
  function harvestFields() {
  document.querySelectorAll('#s-body input:not([type=file]):not([type=checkbox]), #s-body select, #s-body textarea').forEach(el => {
    if (el.id && el.id !== 'nomAlloc' && el.id !== 'shareValue' && !/^nom-\d+-/.test(el.id)) {
      state.fields[el.id] = el.value;
    }
  });
}

  function wireEmployment() {
    const status = document.getElementById('employmentStatus');
    const update = () => {
      const optional = ['Casual / Contract','Retired'].includes(status.value);
      state.fields.employmentStatus = status.value;
      ['employerName', 'workAddress'].forEach(id => {
        const fieldEl = document.querySelector(`[data-field="${id}"]`);
        const marker = fieldEl?.querySelector('.s-required, .s-optional');
        if (marker) {
          marker.className = optional ? 's-optional' : 's-required';
          marker.textContent = optional ? '(optional)' : '*';
        }
        if (optional) {
          delete state.errors[id];
          fieldEl?.classList.remove('error');
          const error = fieldEl?.querySelector('.s-err');
          if (error) error.textContent = '';
        }
      });
    };
    status?.addEventListener('change', update);
    if (status) update();
  }

  function wireAddress() {
    const countryEl = document.getElementById('countryId');
    const countyEl = document.getElementById('countyId');
    const cityEl = document.getElementById('cityId');
    const districtEl = document.getElementById('districtId');

    const find = (items, id) => items.find(x => x.id === Number(id));

    const syncNames = () => {
      const country = find(LocationData.countries, countryEl?.value);
      const county = find(LocationData.counties, countyEl?.value);
      const city = find(LocationData.cities, cityEl?.value);
      const district = find(LocationData.districts, districtEl?.value);

      state.fields.countryId = country?.id ? String(country.id) : '';
      state.fields.country = country?.name || '';

      state.fields.countyId = county?.id ? String(county.id) : '';
      state.fields.county = county?.name || '';

      state.fields.cityId = city?.id ? String(city.id) : '';
      state.fields.town = city?.name || '';

      state.fields.districtId = district?.id ? String(district.id) : '';
      state.fields.district = district?.name || '';

      const summary = document.getElementById('location-summary');
      if (summary) {
        summary.textContent = [country?.name, county?.name, city?.name, district?.name]
          .filter(Boolean).join(' → ') || 'Select your location above';
      }
    };

    const rebuild = (selectEl, options, placeholder, disabled) => {
      if (!selectEl) return;
      selectEl.innerHTML =
        `<option value="">${placeholder}</option>` +
        options.map(x => `<option value="${x.id}">${escHtml(x.name)}</option>`).join('');
      selectEl.disabled = disabled;
    };

    countryEl?.addEventListener('change', () => {
      state.fields.countryId = countryEl.value;
      state.fields.countyId = '';
      state.fields.cityId = '';
      state.fields.districtId = '';

      const counties = LocationData.counties.filter(x => x.parentId === Number(countryEl.value));
      rebuild(countyEl, counties, 'Select county', !countryEl.value);
      rebuild(cityEl, [], 'Select town / city', true);
      rebuild(districtEl, [], 'Select district / ward', true);
      syncNames();
    });

    countyEl?.addEventListener('change', () => {
      state.fields.countyId = countyEl.value;
      state.fields.cityId = '';
      state.fields.districtId = '';

      const cities = LocationData.cities.filter(x => x.parentId === Number(countyEl.value));
      rebuild(cityEl, cities, 'Select town / city', !countyEl.value);
      rebuild(districtEl, [], 'Select district / ward', true);
      syncNames();
    });

    cityEl?.addEventListener('change', () => {
      state.fields.cityId = cityEl.value;
      state.fields.districtId = '';

      const districts = LocationData.districts.filter(x => x.parentId === Number(cityEl.value));
      rebuild(districtEl, districts, 'Select district / ward', !cityEl.value);
      syncNames();
    });

    districtEl?.addEventListener('change', syncNames);

    // Initial state.
    syncNames();
  }

  function wireProducts() {
    document.querySelectorAll('[data-product]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.product;
        const list = Array.isArray(state.selectedProducts) ? state.selectedProducts.slice() : [];
        const idx = list.indexOf(id);
        if (idx === -1) list.push(id); else list.splice(idx, 1);
        state.selectedProducts = list;
        const sel = list.includes(id);
        el.classList.toggle('selected', sel);
        el.setAttribute('aria-checked', String(sel));
      });
    });
    const standingToggle = document.getElementById('standing-toggle');
    if (standingToggle) {
      standingToggle.addEventListener('click', () => {
        state.standingOrder.enabled = !state.standingOrder.enabled;
        standingToggle.classList.toggle('selected', state.standingOrder.enabled);
        standingToggle.setAttribute('aria-checked', String(state.standingOrder.enabled));
        const fields = document.getElementById('standing-fields');
        if (fields) fields.style.display = state.standingOrder.enabled ? 'block' : 'none';
      });
    }
    const syncStandingDays = () => {
      const freqEl = document.getElementById('soFrequency');
      if (!freqEl) return;
      state.standingOrder.frequency = freqEl.value;
      const weekly = freqEl.value === 'Weekly';
      const weekdayField = document.getElementById('so-weekday-field');
      const monthdayField = document.getElementById('so-monthday-field');
      if (weekdayField) weekdayField.style.display = weekly ? 'block' : 'none';
      if (monthdayField) monthdayField.style.display = weekly ? 'none' : 'block';
    };
    const soAmount = document.getElementById('soAmount');
    const soFrequency = document.getElementById('soFrequency');
    const soWeekday = document.getElementById('soWeekday');
    const soMonthday = document.getElementById('soMonthday');
    if (soAmount) soAmount.addEventListener('input', () => { state.standingOrder.amount = soAmount.value; });
    if (soFrequency) soFrequency.addEventListener('change', syncStandingDays);
    if (soWeekday) soWeekday.addEventListener('change', () => { state.standingOrder.weekday = soWeekday.value; });
    if (soMonthday) soMonthday.addEventListener('change', () => { state.standingOrder.monthday = soMonthday.value; });
    syncStandingDays();
  }

  function wireServices() {
    document.querySelectorAll('[data-service]').forEach(el => {
      el.addEventListener('click', () => {
        const key = el.dataset.service;
        if (el.getAttribute('aria-disabled') === 'true') {
          toast('Add the required contact under Personal Details first.', 'warning'); return;
        }
        state.services[key] = !state.services[key];
        el.classList.toggle('selected', state.services[key]);
        el.querySelector('.s-check-icon svg') && (el.querySelector('.s-check-icon svg').style.display = state.services[key] ? 'block' : 'none');
        if (key === 'paybill') {
          const pb = document.getElementById('paybill-section');
          if (pb) pb.style.display = state.services.paybill ? 'block' : 'none';
        }
      });
    });
    // Paybill field changes → save to state
    ['paybillNumber','paybillBusinessName','paybillAlertPhone','paybillAlertPhone2'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => {
        const map = { paybillNumber: 'number', paybillBusinessName: 'businessName', paybillAlertPhone: 'alertPhone', paybillAlertPhone2: 'alertPhone2' };
        state.paybillDetails[map[id]] = el.value;
      });
    });
  }

  function wireFiles() {
    if (state.files.idFront && !state.ocrMatches && !state.ocrBusy && state.iprsStatus==='verified') {
      const target=document.getElementById('s-ocr-status');
      if(target && !document.getElementById('s-ocr-recheck')) {
        const button=document.createElement('button');button.type='button';button.id='s-ocr-recheck';
        button.className='s-btn s-btn-ghost';button.textContent='Verify saved ID image';
        button.addEventListener('click',()=>runOcr(state.files.idFront));target.appendChild(button);
      }
    }
    ['idFront','idBack','passport','signature'].forEach(id => {
      const attach = (el) => {
      if (!el) return;
      el.addEventListener('change', () => {
        const file = el.files[0];
        state.files[id] = file || null;
        state.fileNames[id] = file ? file.name : '';
        state.filePreviews[id] = '';
        delete state.errors[id];

        // Replacing identity evidence invalidates every previous verification result.
        if (id === 'idFront') { invalidateKyc(); }
        if (id === 'passport') { invalidateLiveness(); }

        const nameEl = document.getElementById(`${id}-name`);
        const emptyEl = document.getElementById(`${id}-empty`);
        if (nameEl) {
          nameEl.textContent = file ? '✓ ' + file.name : '';
          nameEl.classList.toggle('visible', !!file);
        }
        if (emptyEl) emptyEl.style.display = file ? 'none' : 'flex';

        const previewEl = document.getElementById(`${id}-preview`);
        if (previewEl) { previewEl.className = 's-file-preview'; previewEl.innerHTML = ''; }
        if (!file) { Store.saveDraft('FILE_REMOVED'); return; }

        const maxBytes = 5*1024*1024;
        const allowed = id !== 'idBack' ? ['image/jpeg','image/png'] : ['image/jpeg','image/png','application/pdf'];
        if (!allowed.includes(file.type) || file.size > maxBytes) { state.errors[id] = !allowed.includes(file.type) ? 'Unsupported file type' : 'File exceeds 5 MB. Please upload a smaller image or resize it.'; state.files[id]=null; state.fileNames[id]=''; UI.toast(state.errors[id], 'warning'); return; }

        if (id === 'signature' && !/^image\//i.test(file.type)) {
          state.errors[id] = 'Signature must be an image (JPG or PNG)';
          state.files[id] = null; state.fileNames[id] = '';
          if (nameEl) { nameEl.textContent = 'Clear signature image · JPG or PNG'; nameEl.classList.remove('visible'); }
          UI.toast('Signature must be uploaded as a JPG or PNG image.', 'warning');
          return;
        }

        if (/^image\//i.test(file.type)) {
          const reader = new FileReader();
          reader.onload = e => {
            state.filePreviews[id] = e.target.result;
            const currentPreview = document.getElementById(`${id}-preview`);
            if (currentPreview) {
              currentPreview.className = 's-file-preview visible';
              currentPreview.innerHTML = `<img src="${e.target.result}" alt="${escHtml(id)} preview">`;
            }
            Store.saveDraft('FILE_UPLOADED').then(()=>Recovery.persistFiles());
          };
          reader.readAsDataURL(file);
        } else if (file.type === 'application/pdf' && previewEl) {
          previewEl.className = 's-file-preview pdf visible';
          previewEl.innerHTML = `<strong>PDF selected</strong><span>${escHtml(file.name)}</span>`;
          Store.saveDraft('FILE_UPLOADED').then(()=>Recovery.persistFiles());
        }

        // When the National ID front is uploaded, run OCR and cross-check it
        // against the personal details the applicant already entered.
        if (id === 'idFront') {
          runOcr(file);
        }
        // When a passport photo is available, prime the liveness button.
        if (id === 'passport') {
          const startBtn = document.getElementById('s-liveness-start');
          if (startBtn && state.ocrMatches && /^image/i.test(file.type)) {
            startBtn.disabled = false;
          }
        }
      });
      };
      attach(document.getElementById(id));
      attach(document.getElementById(id + '-camera'));
    });

    // Signature drawing canvas: draw with mouse, stylus or finger, then
    // convert the drawing to a PNG File so it submits like an upload.
    const drawBtn = document.getElementById('signature-draw-btn');
    const drawPanel = document.getElementById('signature-draw-panel');
    const canvas = document.getElementById('signature-canvas');
    if (drawBtn && drawPanel && canvas) {
      const ctx = canvas.getContext('2d');
      let drawing = false, hasInk = false;
      ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111827';
      const point = event => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: (event.clientX - rect.left) * (canvas.width / rect.width),
          y: (event.clientY - rect.top) * (canvas.height / rect.height)
        };
      };
      const setPanel = open => {
        drawPanel.style.display = open ? 'block' : 'none';
        drawBtn.setAttribute('aria-expanded', String(open));
      };
      drawBtn.addEventListener('click', () => setPanel(drawPanel.style.display === 'none'));
      document.getElementById('signature-draw-cancel')?.addEventListener('click', () => setPanel(false));
      document.getElementById('signature-draw-clear')?.addEventListener('click', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height); hasInk = false;
      });
      canvas.addEventListener('pointerdown', event => {
        if (event.button !== undefined && event.button !== 0) return;
        drawing = true; hasInk = true;
        const p = point(event);
        ctx.beginPath(); ctx.moveTo(p.x, p.y);
        if (canvas.setPointerCapture) { try { canvas.setPointerCapture(event.pointerId); } catch (_) {} }
        event.preventDefault();
      });
      canvas.addEventListener('pointermove', event => {
        if (!drawing) return;
        const p = point(event); ctx.lineTo(p.x, p.y); ctx.stroke(); event.preventDefault();
      });
      const endDraw = () => { drawing = false; };
      canvas.addEventListener('pointerup', endDraw);
      canvas.addEventListener('pointercancel', endDraw);
      canvas.addEventListener('pointerleave', endDraw);
      document.getElementById('signature-draw-save')?.addEventListener('click', () => {
        if (!hasInk) { UI.toast('Please draw your signature first.', 'warning'); return; }
        const dataUrl = canvas.toDataURL('image/png');
        canvas.toBlob(blob => {
          if (!blob) { UI.toast('Could not save the signature drawing. Please try again.', 'warning'); return; }
          const file = new File([blob], 'drawn-signature.png', { type: 'image/png' });
          if (file.size > 5 * 1024 * 1024) { UI.toast('Signature exceeds 5 MB. Please draw a smaller signature.', 'warning'); return; }
          state.files.signature = file;
          state.fileNames.signature = file.name;
          state.filePreviews.signature = dataUrl;
          delete state.errors.signature;
          const nameEl = document.getElementById('signature-name');
          const emptyEl = document.getElementById('signature-empty');
          const previewEl = document.getElementById('signature-preview');
          if (nameEl) { nameEl.textContent = '✓ ' + file.name; nameEl.classList.add('visible'); }
          if (emptyEl) emptyEl.style.display = 'none';
          if (previewEl) { previewEl.className = 's-file-preview visible'; previewEl.innerHTML = `<img src="${dataUrl}" alt="Signature preview">`; }
          const fieldEl = document.querySelector('[data-field="signature"]');
          if (fieldEl) { fieldEl.classList.remove('error'); const errEl = fieldEl.querySelector('.s-err'); if (errEl) errEl.textContent = ''; }
          setPanel(false);
          UI.toast('Signature captured.', 'success');
          Store.saveDraft('FILE_UPLOADED').then(() => Recovery.persistFiles());
        }, 'image/png');
      });
    }

    // Enable camera guidance; verification runs on the backend.
    loadFaceModules();

    // Start the liveness check when the button is clicked.
    const startBtn = document.getElementById('s-liveness-start');
    if (startBtn) startBtn.addEventListener('click', startLiveness);
  }

  // Runs OCR on the uploaded National ID front and compares it with the
  // personal details entered on the Personal step.
  let cancelLivenessCapture = null;
  function invalidateLiveness() {
    if (cancelLivenessCapture) { cancelLivenessCapture(); cancelLivenessCapture = null; }
    state.livenessBusy = false;
    state.kycGeneration = (state.kycGeneration || 0) + 1;
    state.livenessVerified = false; state.selfieCaptured = false; state.livenessScore = null;
    state.livenessVerificationId = null; state.files.selfie = null; state.selfieImage = null;
  }
  function invalidateKyc() {
    invalidateLiveness();
    state.ocrGeneration = (state.ocrGeneration || 0) + 1; state.ocrBusy = false;
    state.documentVerificationId = null; state.ocrStatus = 'idle';
    state.ocrMatches = null; state.ocrExtracted = null;
  }
  async function runOcr(file) {
    if (!file || state.files.idFront !== file) return;
    invalidateKyc();
    const generation = state.ocrGeneration;
    state.ocrBusy = true;
    const container = document.getElementById('s-ocr-status');
    if (container) container.innerHTML = `<div class="s-iprs-checking" style="margin-top:1rem;"><div class="s-spin-sm"></div> Reading your ID and checking verified details…</div>`;
    try {
      const res = await Api.ocrExtract('idFront', file);
      if (generation !== state.ocrGeneration || state.files.idFront !== file) return;
      const data = res?.data || {};
      state.ocrExtracted = data;
      state.ocrMatches = data.ocrCompleted === true && data.ocrMatchesEnteredData === true
        && data.idNumberMatched === true && data.fullNameMatched === true && data.dateOfBirthMatched === true
        && typeof data.documentVerificationId === 'string' && !!data.documentVerificationId;
      state.documentVerificationId = state.ocrMatches ? data.documentVerificationId : null;
      state.ocrStatus = state.ocrMatches ? 'verified' : 'failed';
      if (container) container.innerHTML = `<span class="s-iprs-badge ${state.ocrMatches ? 'verified' : 'failed'}" style="margin-top:1rem;">${state.ocrMatches ? '✓' : '⚠'} ${escHtml(data.message || 'OCR could not verify the document.')}</span>`;
      const button = document.getElementById('s-liveness-start');
      if (button) button.disabled = !state.ocrMatches || !state.files.passport;
      Store.saveDraft('OCR_COMPLETED');
    } catch (err) {
      if (generation !== state.ocrGeneration) return;
      state.ocrStatus = 'failed'; state.ocrMatches = false;
      if (container) container.innerHTML = `<span class="s-iprs-badge failed" style="margin-top:1rem;">⚠ ${escHtml(err.message || 'OCR failed. Please retry.')}</span>`;
    } finally {
      if (generation === state.ocrGeneration) state.ocrBusy = false;
    }
  }

  // Camera capture needs no downloaded browser face models. All verification is server-side.
  function loadFaceModules() {
    state.faceModelsLoaded = true;
    const button = document.getElementById('s-liveness-start');
    if (button) button.disabled = !state.files.passport || !state.ocrMatches;
  }
  async function startLiveness() {
    if (state.livenessBusy || !state.files.passport || !state.ocrMatches || !state.documentVerificationId) return;
    invalidateLiveness();
    const generation = state.kycGeneration, passport = state.files.passport, captureStep = state.step;
    const button = document.getElementById('s-liveness-start');
    const content = document.getElementById('s-liveness-content');
    let stream = null;
    const video = document.createElement('video');
    video.autoplay = true; video.muted = true; video.playsInline = true;
    video.style.cssText = 'width:100%;max-height:360px;border-radius:8px;background:#000;';
    state.livenessBusy = true;
    const speechSupported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    let voiceEnabled = speechSupported, voiceToggle = null;
    const speak = text => {
      if (!voiceEnabled || !speechSupported) return;
      try {
        // Replace obsolete instructions rather than queueing them behind the current action.
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-GB'; utterance.rate = 1.05;
        const voices = window.speechSynthesis.getVoices();
        const localEnglish = voices.find(voice => voice.localService && /^en[-_]/i.test(voice.lang));
        if (localEnglish) utterance.voice = localEnglish;
        utterance.onerror = event => {
          if (event.error === 'interrupted' || event.error === 'canceled') return;
          voiceEnabled = false;
          if (voiceToggle) {
            voiceToggle.textContent = 'Voice unavailable — follow the screen';
            voiceToggle.setAttribute('aria-pressed', 'false');
          }
        };
        window.speechSynthesis.speak(utterance);
      } catch (err) { voiceEnabled = false; }
    };
    const cleanup = () => {
      if (speechSupported) window.speechSynthesis.cancel();
      if (stream) stream.getTracks().forEach(t => t.stop()); video.srcObject = null;
    };
    // Called during the Start button gesture to enable speech in supporting browsers.
    speak('Keep your face centred. Follow the spoken instructions when capture starts.');
    cancelLivenessCapture = cleanup;
    const current = () => generation === state.kycGeneration && state.files.passport === passport && state.step === captureStep && video.isConnected;
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const snap = async () => {
      if (!video.videoWidth || !video.videoHeight) throw new Error('Camera is not ready. Please retry.');
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.80));
      if (!blob) throw new Error('Unable to capture camera image.');
      return blob;
    };
    // Capture only newly presented video frames; never manufacture distinct images.
    let lastMediaTime = -1;
    const freshFrame = deadline => new Promise((resolve, reject) => {
      let callbackId = null, timer = null, poll = null, settled = false, capturing = false;
      const finish = (error, blob) => {
        if (settled) return;
        settled = true; clearTimeout(timer); clearInterval(poll);
        if (callbackId !== null && typeof video.cancelVideoFrameCallback === 'function')
          video.cancelVideoFrameCallback(callbackId);
        error ? reject(error) : resolve(blob);
      };
      const inspect = async mediaTime => {
        if (settled || capturing) return;
        if (!current()) return finish(new Error('Capture cancelled.'));
        if (document.hidden) return finish(new Error('Keep this tab visible during liveness capture, then retry.'));
        if (stream?.getVideoTracks().some(track => track.readyState !== 'live'))
          return finish(new Error('The camera stopped. Close other camera applications and retry.'));
        if (mediaTime > lastMediaTime && video.readyState >= 2) {
          capturing = true;
          lastMediaTime = mediaTime;
          try { finish(null, await snap()); } catch (err) { finish(err); }
        }
      };
      const schedule = () => {
        if (settled || capturing) return;
        if (typeof video.requestVideoFrameCallback === 'function') {
          try {
            callbackId = video.requestVideoFrameCallback((now, metadata) => {
              callbackId = null;
              inspect(metadata.mediaTime);
              schedule();
            });
          } catch (err) { /* Playback-time fallback remains active. */ }
        }
      };
      timer = setTimeout(() => finish(new Error(
        'The camera is not supplying fresh frames. Keep this tab active and retry.'
      )), Math.max(1, Math.min(3000, deadline - performance.now())));
      // Some browsers stop delivering presentation callbacks even while video plays.
      // Advancing playback time allows capture; byte hashing still rejects duplicates.
      poll = setInterval(() => inspect(video.currentTime), 50);
      schedule();
    });
    const frameHash = async blob => {
      const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
      return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
    };
    const challengePrompt = (action, frameIndex) => {
      if (action === 'LOOK_STRAIGHT')
        return 'Look straight ahead. Keep your head still and your eyes open.';
      if (frameIndex < 10)
        return 'Face forward with eyes open and a relaxed expression. Wait for the next instruction.';
      if (frameIndex >= 25)
        return 'Return to facing forward. Open your eyes, relax your expression, and hold still.';
      const activePrompts = {
        BLINK: 'Now close both eyes briefly, then open them. Repeat once.',
        TURN_LEFT: 'Now turn gently towards YOUR left. Hold briefly; keep your face visible.',
        TURN_RIGHT: 'Now turn gently towards YOUR right. Hold briefly; keep your face visible.',
        SMILE: 'Now smile clearly and hold the smile briefly.'
      };
      return activePrompts[action];
    };
    const spokenPrompt = (action, frameIndex) => {
      if (action === 'LOOK_STRAIGHT') return 'Look straight. Keep still, eyes open.';
      if (frameIndex < 10) return 'Face forward. Wait.';
      if (frameIndex >= 25) return 'Face forward. Eyes open. Relax.';
      return {BLINK:'Blink twice.', TURN_LEFT:'Turn to your left.',
        TURN_RIGHT:'Turn to your right.', SMILE:'Smile.'}[action];
    };
    const labels = {LOOK_STRAIGHT:'Look straight at the camera', BLINK:'Keep eyes open, blink twice, then open them',
      TURN_LEFT:'Face forward, turn left slightly, then return', TURN_RIGHT:'Face forward, turn right slightly, then return',
      SMILE:'Relax your face, smile, then relax again'};
    window.addEventListener('pagehide', cleanup, {once:true});
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
        throw new Error('Camera requires HTTPS or localhost and a supported browser.');
      if (button) { button.disabled = true; button.textContent = 'Allow camera access…'; }
      if (content) {
        content.innerHTML = ''; content.appendChild(video);
        voiceToggle = document.createElement('button'); voiceToggle.type = 'button';
        voiceToggle.textContent = speechSupported ? 'Voice: On' : 'Voice unavailable — follow the screen';
        voiceToggle.disabled = !speechSupported;
        voiceToggle.setAttribute('aria-pressed', String(voiceEnabled));
        voiceToggle.style.cssText = 'margin:8px;padding:10px 16px;cursor:pointer;';
        voiceToggle.addEventListener('click', () => {
          voiceEnabled = !voiceEnabled;
          voiceToggle.textContent = voiceEnabled ? 'Voice: On' : 'Voice: Off';
          voiceToggle.setAttribute('aria-pressed', String(voiceEnabled));
          if (voiceEnabled) speak('Voice instructions enabled. Follow the current instruction on screen.');
          else window.speechSynthesis.cancel();
        });
        content.appendChild(voiceToggle);
      }
      stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
      if (!current()) return;
      video.srcObject = stream; await video.play();
      const sessionRes = await Api.livenessSession(state.appRef);
      if (!current()) return;
      const session = sessionRes?.data || sessionRes;
      if (session.mode === 'BASIC') {
        if (!session.sessionId) throw new Error('Server returned an invalid capture session.');
        const help = document.createElement('p');
        help.textContent = 'Centre your face, then click Take selfie. This saves a photo for manual review; it does not verify liveness.';
        const capture = document.createElement('button'); capture.type = 'button'; capture.textContent = 'Take selfie';
        capture.style.cssText = 'padding:14px;margin:12px;cursor:pointer;';
        content.appendChild(help); content.appendChild(capture);
        speak('Centre your face. Click Take selfie when ready.');
        await new Promise(resolve => {
          const monitor = setInterval(() => { if (!current()) { clearInterval(monitor); resolve(); } }, 200);
          capture.addEventListener('click', () => { clearInterval(monitor); resolve(); }, {once:true});
        });
        if (!current()) return;
        capture.disabled = true;
        const blob = await snap();
        if (!current()) return;
        const selfieFile = new File([blob], 'selfie-capture.jpg', {type:'image/jpeg'});
        const fd = new FormData();
        fd.append('appRef',state.appRef); fd.append('sessionId',session.sessionId);
        fd.append('passport',passport,passport.name); fd.append('selfie',selfieFile,selfieFile.name);
        cleanup();
        if (button) button.textContent = 'Saving selfie…';
        const res = await Api.livenessVerify(fd), data = res?.data || res;
        if (generation !== state.kycGeneration || state.step !== captureStep || state.files.passport !== passport) return;
        if (data.mode !== 'BASIC' || data.selfieCaptured !== true || !data.selfieCaptureId)
          throw new Error(data.message || 'Selfie could not be saved. Please retry.');
        state.files.selfie = selfieFile; state.selfieCaptured = true; state.livenessVerified = false;
        // Existing multipart submission reference transports SCP; backend checks the distinct capture outcome.
        state.livenessVerificationId = data.selfieCaptureId; state.livenessScore = null;
        content.innerHTML = '<p class="s-verified-badge">Selfie captured — manual identity review required.</p>';
        Store.saveDraft('SELFIE_CAPTURED').then(()=>Recovery.persistFiles());
        return;
      }
      if (session.mode && session.mode !== 'FULL') throw new Error('Unsupported capture mode.');
      if (!session.sessionId || !Array.isArray(session.challenge) || session.challenge.length !== 3
          || session.challenge[0] !== 'LOOK_STRAIGHT' || session.challenge.some(action => !labels[action]))
        throw new Error('Server returned an invalid liveness challenge.');
      const guidance = document.createElement('div');
      guidance.setAttribute('role','status'); guidance.setAttribute('aria-live','polite');
      guidance.style.cssText = 'padding:16px;font-size:1.1rem;font-weight:700;text-align:center;';
      content.appendChild(guidance);
      const progress = document.createElement('progress'); progress.max = 120; progress.value = 0; progress.style.width = '100%'; content.appendChild(progress);
      const attempts = document.createElement('p'); attempts.textContent = `Attempts available: ${session.maxAttempts}. Follow each instruction only when it appears. Keep this tab active; left and right mean YOUR left and right.`; content.appendChild(attempts);
      const frames = [], uniqueHashes = new Set(); let selfie = null;
      let duplicatesSkipped = 0;
      for (const [actionIndex, action] of session.challenge.entries()) {
        guidance.textContent = `Step ${actionIndex + 1} of 3 — Get ready: face forward, eyes open, expression relaxed. Do not perform the movement yet.`;
        speak('Get ready. Face forward.');
        await pause(2000);
        if (!current()) return;
        if (button) button.textContent = 'Capturing…';
        // Forty genuinely distinct frames per action, with a bounded stall timeout.
        const deadline = performance.now() + 12000;
        let accepted = 0;
        while (accepted < 40) {
          if (!current()) return;
          if (performance.now() >= deadline)
            throw new Error('The camera supplied too few distinct frames. Keep this tab active, close other camera applications and retry.');
          const prompt = `Step ${actionIndex + 1} of 3 — ${challengePrompt(action, accepted)}`;
          if (guidance.textContent !== prompt) {
            guidance.textContent = prompt;
            speak(spokenPrompt(action, accepted));
          }
          // Give each neutral/action/return phase enough time to be seen and performed.
          await pause(150);
          if (!current()) return;
          const frame = await freshFrame(deadline);
          if (!current()) return;
          const hash = await frameHash(frame);
          if (!current()) return;
          if (uniqueHashes.has(hash)) { duplicatesSkipped++; continue; }
          uniqueHashes.add(hash); frames.push(frame);
          if (action === 'LOOK_STRAIGHT' && accepted === 20) selfie = frame;
          accepted++; progress.value = frames.length;
        }

      }
      if (!current()) return;
      cleanup();
      console.info('Liveness capture counts', {received: frames.length, unique: uniqueHashes.size, duplicatesSkipped});
      if (frames.length !== 120 || uniqueHashes.size !== 120)
        throw new Error('Capture was incomplete. Please start a new liveness capture.');
      if (!selfie) throw new Error('Unable to capture a reference selfie.');
      const selfieFile = new File([selfie], 'liveness-selfie.jpg', {type:'image/jpeg'});
      const fd = new FormData();
      fd.append('appRef', state.appRef); fd.append('sessionId', session.sessionId);
      fd.append('passport', passport, passport.name); fd.append('selfie', selfieFile, selfieFile.name);
      frames.forEach((frame,i) => fd.append('evidence', frame, `frame-${String(i).padStart(2,'0')}.jpg`));
      guidance.textContent = 'Capture complete. Checking your identity…';
      progress.value = 120;
      speak('Capture complete. Checking.');
      if (button) button.textContent = 'Checking…';
      const res = await Api.livenessVerify(fd);
      if (generation !== state.kycGeneration || state.step !== captureStep || state.files.passport !== passport) return;
      const data = res?.data || res;
      if (data.livenessPassed !== true || data.faceMatched !== true || !data.livenessVerificationId)
        throw new Error(data.message || 'Liveness or identity face match failed. Please retry.');
      state.files.selfie = selfieFile;
      state.livenessVerificationId = data.livenessVerificationId;
      state.selfieCaptured = false; state.livenessVerified = true; state.livenessScore = data.faceMatchScore ?? null;
      state.selfieImage = null;
      if (content) content.innerHTML = `<span class="s-verified-badge">✓ ${escHtml(data.message || 'Liveness and identity verified.')}</span>`;
      Store.saveDraft('LIVENESS_COMPLETED').then(()=>Recovery.persistFiles());
    } catch (err) {
      if (generation === state.kycGeneration) {
        state.livenessVerified = false; state.selfieCaptured = false; state.livenessVerificationId = null;
        state.livenessLimitReached = /Maximum liveness attempts/i.test(err.message || '');
        const message = /Repeated still|repeated frames/i.test(err.message || '')
          ? 'The camera sent repeated images. Keep this tab active, close other camera applications, and retry with a new capture.'
          : err.message || 'Camera or verification failed. Please retry.';
        if (content) content.innerHTML = `<p style="color:var(--s-error);">${escHtml(message)}</p>`;
      }
    } finally {
      cleanup(); window.removeEventListener('pagehide', cleanup);
      if (cancelLivenessCapture === cleanup) cancelLivenessCapture = null;
      if (generation === state.kycGeneration) state.livenessBusy = false;
      if (button && generation === state.kycGeneration) {
        button.disabled = state.livenessVerified || state.selfieCaptured || state.livenessLimitReached;
        button.textContent = state.selfieCaptured ? 'Selfie captured' : state.livenessVerified ? 'Verified' : state.livenessLimitReached ? 'Contact support to continue' : 'Retry liveness check';
      }
    }
  }
  /* ── Success screen ── */
  function renderSuccess() {
    document.getElementById('s-stepper').style.display = 'none';
    document.querySelector('.s-actions').style.display = 'none';
    document.getElementById('s-card-top').style.display = 'none';
    document.getElementById('s-body').innerHTML = `
      <div class="s-success">
        <div class="s-success-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2>Welcome to Fortune SACCO!</h2>
        <p>Your membership application is under review.<br>We'll contact you within 24hrs.</p>
        <div class="s-success-ref">${state.appRef}</div>
        <div class="s-next-steps">
          <p style="font-size:0.75rem;font-weight:700;color:var(--s-slate);letter-spacing:0.07em;text-transform:uppercase;margin-bottom:0.5rem;">What happens next</p>
          <div class="s-next-step-item"><div class="s-next-num">1</div><div>The membership committee reviews your application and KYC documents.</div></div>
          <div class="s-next-step-item"><div class="s-next-num">2</div><div>Your shares account is activated and your member number is issued via SMS and email. For any Enquiry Please contact our support team. 0111 054 300</div></div>
          <div class="s-next-step-item"><div class="s-next-num">3</div><div>${state.services.internetBanking ? 'Internet Banking' : ''}${state.services.internetBanking && state.services.mobileBanking ? ' &amp; ' : ''}${state.services.mobileBanking ? 'Mobile Banking' : ''} credentials are sent to you once the account is active.</div></div>
        </div>
      </div>`;
  }

  /* ── Toast ── */
  function toast(msg, type='info') {
    msg = customerDisplayMessage(msg);
    const icons = {
      success: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
      error:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      warning: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      info:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    };
    const el = document.createElement('div');
    el.className = `s-toast ${type}`;
    el.setAttribute('role','alert');
    el.innerHTML = `<span style="flex-shrink:0">${icons[type]||icons.info}</span><span>${escHtml(String(msg))}</span>`;
    document.getElementById('s-toasts').appendChild(el);
    setTimeout(() => { el.style.cssText += 'opacity:0;transform:translateX(100%);transition:0.3s;'; setTimeout(() => el.remove(), 300); }, 4500);
  }

  function showSessionExpired(message){
    const m=document.getElementById('s-session-expired');
    if(!m)return;
    document.getElementById('s-session-expired-title').textContent='Session ended';
    document.getElementById('s-session-expired-message').textContent=message||'Your registration session has ended. Start a new application to continue.';
    m.classList.add('open');
  }
  function showSessionWarning(seconds){
    const m=document.getElementById('s-session-warning');
    if(!m)return;
    document.getElementById('s-session-warning-title').textContent='Are you still there?';
    document.getElementById('s-session-warning-message').textContent=`Your registration session will reset in about ${seconds} seconds because of inactivity. Continue using the form to keep your session active.`;
    m.classList.add('open');
  }
  function hideSessionExpired(){document.getElementById('s-session-expired')?.classList.remove('open');}
  function hideSessionWarning(){document.getElementById('s-session-warning')?.classList.remove('open');}
  return { renderStepper, renderStep, renderSuccess, toast, showSessionExpired, showSessionWarning, hideSessionExpired, hideSessionWarning };
})();

/* ── APP ────────────────────────────────────────────────────── */
const Recovery = (() => {
  let fileQueue=Promise.resolve();
  const synced=new WeakMap();
  async function persistFiles() {
    const s=Store.state;
    if (!Config.draft.apiEnabled) return true;
    const work=async()=>{
      if (!s.sessionToken || s.authRequired || s.recoveryLoading || s.recoveryChoices) return false;
      if (!await Store.saveDraft('DOCUMENT_BACKUP')) return false;
      const draftId=s.draftId, generation=s.sessionGeneration;
      try {
        for (const kind of ['idFront','idBack','passport','signature','selfie']) {
          const f=s.files[kind];
          if (!f || synced.get(f)===draftId+':'+kind) continue;
          await Api.saveDraftFile(draftId,kind,f);
          if (generation!==s.sessionGeneration) return false;
          synced.set(f,draftId+':'+kind);
        }
        return true;
      } catch (_) { return false; }
    };
    const pending=fileQueue.then(work,work);fileQueue=pending.catch(()=>false);return pending;
  }
  function expire() {
    const s=Store.state;
    s.iprsStatus=null;s.idValidationStatus='idle';s.idValidationFingerprint=null;s.iprsVerifiedFingerprint=null;
    s.documentVerificationId=null;s.livenessVerificationId=null;s.ocrMatches=null;s.ocrStatus='idle';s.ocrExtracted=null;
    s.selfieCaptured=false;s.livenessVerified=false;s.livenessScore=null;
    s.ocrGeneration=(s.ocrGeneration||0)+1;s.kycGeneration=(s.kycGeneration||0)+1;
    s.ocrBusy=false;s.livenessBusy=false;s.loading=false;s.step=3;s.kycRenewalRequired=true;
    Store.cacheDraft();UI.renderStep();
    UI.toast('Repeat identity verification on Personal details. Your application and any completed payment have been retained.','warning');
  }
  async function lookup() {
    const s=Store.state;s.recoveryLookupPending=true;
    try {
      const r=await Api.resumableDrafts(), rows=r.data||r;
      if (!Array.isArray(rows)) throw Error('Invalid recovery response');
      if (!rows.length) {
        s.recoveryLookupPending=false;s.resumeRequested=false;s.authRequired=false;s.recoveryOwner=null;
        s.step=2;s.loading=false;Store.startAutosave();UI.renderStep();
        UI.toast('No saved application was found for this verified contact. You can begin a new application.','info');return;
      }
      s.recoveryChoices=rows;s.recoveryLookupPending=false;s.loading=false;
      if (rows.length===1) await restore(rows[0].draftId); else UI.renderStep();
    } catch (_) {
      s.recoveryLookupPending=true;s.loading=false;UI.renderStep();
      UI.toast('We could not check your saved application. Retry to continue; no payment is needed.','warning');
    }
  }
  async function restore(id) {
    const s=Store.state;if(s.recoveryLoading)return;s.recoveryLoading=true;s.loading=true;
    try {
      const r=await Api.resumeDraft(id),d=r.data||r;
      const restored={};
      for (const item of d.submitted ? [] : (d.files||[])) {
        const blob=await Api.draftFile(id,item.kind);
        const ext=item.contentType==='application/pdf'?'pdf':item.contentType==='image/png'?'png':'jpg';
        restored[item.kind]=new File([blob],item.kind+'.'+ext,{type:item.contentType});
      }
      const token=s.sessionToken,channel=s.channel,contact=s.fields[channel==='email'?'email':'phone'];
      // Preserve verification references already cached in this tab in case
      // the resume response omits them; they are only reused while IPRS is
      // still valid, and the backend re-validates them on submission.
      const cachedDocId=s.documentVerificationId,cachedLiveId=s.livenessVerificationId;
      Store.resetSession(false);
      const fields={...(d.fields||{})},extras=fields.__widget||{};delete fields.__widget;
      delete fields.otp;delete fields.emailOtp;
      Store.hydrate({...extras,...d,fields,channel,sessionToken:token,verified:true});
      s.fields[channel==='email'?'email':'phone']=contact;
      s.verified=true;s.emailVerified=channel==='email';s.files=restored;
      for(const [kind,file] of Object.entries(restored)) {
        s.fileNames[kind]=file.name;
        if(file.type.startsWith('image/')) s.filePreviews[kind]=URL.createObjectURL(file);
        synced.set(file,id+':'+kind);
      }
      if(restored.selfie)s.selfieImage=s.filePreviews.selfie;
      const k=d.kyc||{};s.kycRenewalRequired=false;
      s.iprsStatus=k.iprsVerified?'verified':null;s.idValidationStatus=k.iprsVerified?'verified':'idle';
      const f=s.fields,fp=`${String(f.idNumber||'').trim()}|${f.dob||''}|${String(f.firstName||'').trim().toLowerCase()}|${String(f.lastName||'').trim().toLowerCase()}|${String(f.middleName||'').trim().toLowerCase()}`;
      s.idValidationFingerprint=k.iprsVerified?fp:null;s.iprsVerifiedFingerprint=k.iprsVerified?fp:null;
      // A saved KYC record that carries a verification reference has already
      // passed, even if the boolean flag is not repeated by the backend.
      const serverDocId=k.documentVerificationId||d.documentVerificationId||extras.documentVerificationId;
      const serverLiveId=k.livenessVerificationId||d.livenessVerificationId||extras.livenessVerificationId;
      const canReuseCached=k.iprsVerified===true&&k.documentVerified!==false;
      const docVerificationId=typeof serverDocId==='string'&&serverDocId?serverDocId:(canReuseCached&&cachedDocId?cachedDocId:null);
      const liveVerificationId=typeof serverLiveId==='string'&&serverLiveId?serverLiveId:((k.iprsVerified===true&&k.captureVerified!==false)&&cachedLiveId?cachedLiveId:null);
      const documentPassed=k.documentVerified===true||d.documentVerified===true||(k.documentVerified!==false&&!!docVerificationId);
      const capturePassed=k.captureVerified===true||d.captureVerified===true||(k.captureVerified!==false&&!!liveVerificationId);
      s.ocrMatches=documentPassed;s.ocrStatus=documentPassed?'verified':'idle';
      s.documentVerificationId=docVerificationId;
      s.livenessVerificationId=liveVerificationId;
      s.selfieCaptured=capturePassed&&k.captureMode==='BASIC';
      s.livenessVerified=capturePassed&&k.captureMode!=='BASIC';
      s.authRequired=false;s.resumeRequested=false;s.recoveryLookupPending=false;s.recoveryLoading=false;s.recoveryChoices=null;
      s.loading=false;s.step=Math.min(11,Math.max(2,Number(d.currentStep)||2));
      if(d.payment?.paymentStatus==='COMPLETED') {
        s.step=11;s.submissionStatus='RETRY_PENDING';
        s.submissionMessage='Your payment has been received. Continue submission without paying again.';
      }
      // Paid status never bypasses an expired or missing IPRS verification.
      if (!d.submitted && !k.iprsVerified && (Number(d.currentStep)>=3 || d.payment?.paymentStatus==='COMPLETED')) {
        s.step=3;s.kycRenewalRequired=true;
      }
      Store.startAutosave();Store.cacheDraft();
      document.getElementById('s-ref-display').textContent='Ref: '+s.appRef;
      if(d.submitted) {s.submissionStatus='SUBMITTED';s.draftStatus='COMPLETED';s.step=11;UI.renderSuccess();return;}
      UI.renderStep();UI.toast(s.kycRenewalRequired ? 'Your application is restored. Repeat identity verification on Personal details; any completed payment is retained.' : 'Your saved application has been restored.',s.kycRenewalRequired?'warning':'success');
    } finally {s.recoveryLoading=false;s.loading=false;}
  }
  return {lookup,restore,persistFiles,expire};
})();

const App = (() => {
  const { state } = Store;

  function harvest() {
    document.querySelectorAll('#s-body input:not([type=file]):not([type=checkbox]), #s-body select, #s-body textarea').forEach(el => {
      if (el.id && el.id !== 'nomAlloc' && el.id !== 'shareValue' && !/^nom-\d+-/.test(el.id) &&
          !['countryId','countyId','cityId','districtId'].includes(el.id)) {
        state.fields[el.id] = el.value;
      }
    });
	
	//  Explicitly handle share count
  const shareCount = document.getElementById('shareCount');
  if (shareCount) {
    state.fields.shareCount = shareCount.value;
  }
    // Location hierarchy is maintained by wireAddress().
    if (state.step === 4) {
      const country = document.getElementById('countryId');
      const county = document.getElementById('countyId');
      const city = document.getElementById('cityId');
      const district = document.getElementById('districtId');
      if (country) state.fields.countryId = country.value;
      if (county) state.fields.countyId = county.value;
      if (city) state.fields.cityId = city.value;
      if (district) state.fields.districtId = district.value;

      state.fields.country = LocationData.countries.find(x => x.id === Number(state.fields.countryId))?.name || '';
      state.fields.county = LocationData.counties.find(x => x.id === Number(state.fields.countyId))?.name || '';
      state.fields.town = LocationData.cities.find(x => x.id === Number(state.fields.cityId))?.name || '';
      state.fields.district = LocationData.districts.find(x => x.id === Number(state.fields.districtId))?.name || '';
    }

    // Standing order fields
    const soAmt = document.getElementById('soAmount');
    const soFrq = document.getElementById('soFrequency');
    const soWeekday = document.getElementById('soWeekday');
    const soMonthday = document.getElementById('soMonthday');
    if (soAmt) state.standingOrder.amount    = soAmt.value;
    if (soFrq) state.standingOrder.frequency = soFrq.value;
    if (soWeekday) state.standingOrder.weekday = soWeekday.value;
    if (soMonthday) state.standingOrder.monthday = soMonthday.value;

    // Nominees (multi-entry cards) — merged into state.nominees + legacy flat fields
    if (typeof collectNominees === 'function') collectNominees();
  }

  async function handleNext() {
    if (state.recoveryChoices) {
      try { await Recovery.restore(document.getElementById('resume-choice').value); }
      catch (_) { UI.renderStep(); UI.toast('We could not restore your application. Please retry.','warning'); }
      return;
    }
    if (state.recoveryLookupPending) { await Recovery.lookup(); return; }
    if(state.sessionInvalidated || state.loading || state.loadingPayment)return; SessionActivity.touch();
    harvest();
    if (state.authRequired && state.recoveryOwner) {
      const contact = String(state.channel === 'email' ? state.fields.email : state.fields.phone).trim().toLowerCase();
      if (state.channel !== state.recoveryOwner.channel || contact !== state.recoveryOwner.contact) {
        UI.toast('Use the same phone or email as this saved application. Choose Start a new application to register someone else.', 'warning'); return;
      }
    }
    state.errors = {};
    const { ok, errors } = Validate.step(state.step, state.fields, state.otpSent, state.files, state);
    if (!ok) {
      state.errors = errors;
      UI.renderStep();
      const firstErr = Object.keys(errors)[0];
      document.getElementById(firstErr)?.focus();
      // Specific consent failure toast
      if (errors.consent || errors.tcAccepted) {
        UI.toast('Please provide consent and accept the Terms & Conditions to continue.', 'warning');
      }
      if (errors.requiredSummary) {
        UI.toast(errors.requiredSummary, 'warning');
      }
      return;
    }

    if (state.step === 3 && state.idValidationStatus !== 'verified') {
      state.loading = false;
      state.errors.idNumber = state.memberExists
        ? 'ID number already exists in our records. Please contact support for further assistance.'
        : (state.idValidationMessage || 'Please complete ID and identity verification before continuing.');
      UI.renderStep();
      document.getElementById('idNumber')?.focus();
      return;
    }

    state.loading = true;
    UI.renderStep();

    try {
      /* Step 1 — Verification (Phone or Email OTP) */
      if (state.step === 1 && !state.verified) {
        const isEmail = state.channel === 'email';
        const otpSent = isEmail ? state.emailOtpSent : state.otpSent;

        if (!otpSent) {
          try {
            let res, ref;
            if (isEmail) {
              res = await Api.sendEmailOtp(state.fields.email);
              ref = 'email';
            } else {
              // Send OTP to the provided phone number. The backend may reject
              // numbers already registered in CBS with a specific message.
              res = await Api.sendOtp(state.fields.phone, 'phone');
              ref = 'phone';
            }
            const otpReference = res.data?.otpReference ?? null;
            if (!otpReference) throw new Error('OTP could not be initiated. No OTP reference was returned.');
            if (isEmail) {
              state.emailOtpReference = otpReference;
              state.emailOtpSent = true;
              state.errors.email = '';
            } else {
              state.otpReference = otpReference;
              state.otpSent = true;
              state.errors.phone = '';
            }
            state.loading = false;
            UI.renderStep();
            await Store.saveDraft('OTP_SENT');
            UI.toast(isEmail ? 'OTP sent — check your email' : 'OTP sent — check your phone', 'success');
            return;
          } catch (err) {
            state.loading = false;
            if (isEmail) {
              state.emailOtpSent = false;
              state.emailOtpReference = null;
              state.errors.email = err?.message || 'We could not verify this email address. Please try again.';
            } else {
              state.otpSent = false;
              state.otpReference = null;
              state.errors.phone = err?.message || 'We could not verify this mobile number. Please try again.';
            }
            UI.renderStep();
            document.getElementById(isEmail ? 'email' : 'phone')?.focus();
            UI.toast(isEmail ? state.errors.email : state.errors.phone, 'error');
            return;
          }
        } else {
          if (isEmail) {
            if (!state.emailOtpReference) throw new Error('OTP session expired. Please request a new OTP.');
            const resE = await Api.verifyEmailOtp(state.fields.email, state.fields.emailOtp, state.emailOtpReference);
            state.sessionToken = captureToken(resE) || null;
            state.emailVerified = true;
            state.emailOtpReference = null;
            if (!state.resumeRequested && !state.authRequired) await Store.saveDraft('EMAIL_VERIFIED');
            UI.toast('Email verified ✓', 'success');
          } else {
            if (!state.otpReference) throw new Error('OTP session expired. Please request a new OTP.');
            const res = await Api.verifyOtp(state.fields.phone, state.fields.otp, state.otpReference);
            state.sessionToken = captureToken(res) || null;
            state.otpReference = null;
            if (!state.resumeRequested && !state.authRequired) await Store.saveDraft('PHONE_VERIFIED');
            UI.toast('Phone verified ✓', 'success');
          }
          if (!state.sessionToken) throw new Error('We could not complete verification. Please request another code.');
          state.verified = true;
          if (state.resumeRequested || state.authRequired) {
            await Recovery.lookup();
            state.loading=false; return;
          }

        }
      }

      /* Step 11 — Payment + Submit */
      if (state.step === Config.steps.length) {
        const total = state._computedPaymentTotal || (Config.registrationFee + Config.sharesDeposit);
        await startOrResumePayment(total);
        return;
      }

      Store.markStepCompleted(state.step);
      await Store.saveDraft('STEP_COMPLETED');
      state.step++;
      Store.markStepStarted(state.step);
      await Store.saveDraft('STEP_STARTED');
      state.loading = false;
      UI.renderStepper();
      UI.renderStep();
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (err) {
      state.loading = false;
      document.getElementById('s-pay-modal').classList.remove('open');
      if(err?.sessionInvalidated || state.sessionInvalidated)return;
      const message = err?.message || 'Something went wrong — please try again';
      UI.toast(message, 'error');
      if (state.step === 1) state.errors.phone = message;
      UI.renderStep();
    }
  }

  async function finalSubmit() {
    if(state.sessionInvalidated)return;
    if (state.paymentStatus !== 'COMPLETED' || !state.mpesaReceiptNumber) {
      throw new Error('Payment must be confirmed before the application can be submitted.');
    }
    if (!submissionPreflight()) return;
    if (state.submissionStatus === 'SUBMITTING') return;
    state.submissionStatus = 'SUBMITTING'; state.submissionMessage = ''; state.loading = true;
    Store.cacheDraft(); UI.renderStep();
    await Recovery.persistFiles();
    const fd = new FormData();

    // Text payload as JSON part "data".
    // Keep the existing backend contract: application fields are flattened
    // into the JSON payload, while the structured widget sections are sent
    // as JSON strings and the documents are sent as multipart file parts.
    // OTP is authentication/session data and is intentionally not submitted.
    // shareValue is a UI/calculation value and is not part of the application
    // request contract; shareCount remains included.
    const SKIP = new Set(['idFront','idBack','passport','signature','selfie','otp','emailOtp','shareValue','channel','nomAlloc','nomUnder18']);
    const payload = {};
    Object.keys(state.fields).forEach(k => {
      if (!SKIP.has(k)) payload[k] = state.fields[k] ?? '';
    });
    // Send the backend's canonical employment status, not the raw occupation
    // label shown in the newer Occupation step.
    payload.employmentStatus       = backendEmploymentStatus(state.fields.employmentStatus);
    payload.appRef             = state.appRef;
    payload.mpesaReceiptNumber = state.mpesaReceiptNumber;
    payload.paymentAmount      = state.paymentAmount;
    payload.paymentStatus      = state.paymentStatus;
    payload.checkoutRequestId  = state.checkoutRequestId;
    payload.paymentPhone       = state.fields.paymentPhone || state.fields.phone || '';
    const chosenProducts = Array.isArray(state.selectedProducts) ? state.selectedProducts.slice() : [];
    payload.selectedProducts   = JSON.stringify(['share-capital', 'mwelekeo', ...chosenProducts]);
    // Legacy single-product field kept for the existing backend contract.
    payload.selectedProduct    = chosenProducts[0] || 'jiinue';
    // Structured data captured by Step 7 — submitted exactly as captured.
    payload.services           = JSON.stringify(state.services);
    payload.standingOrder      = JSON.stringify(state.standingOrder);
    payload.paybillDetails     = JSON.stringify(state.paybillDetails);
    // Nominees (multi-entry, with % benefit allocation). Legacy flat
    // nominee fields remain on the payload for backward compatibility.
    if (Array.isArray(state.nominees) && state.nominees.length) {
      payload.nominees = JSON.stringify(state.nominees.map(n => ({
        name: n.name || '', relationship: n.relationship || '',
        phone: n.phone || '', idNumber: n.idNumber || '',
        under18: n.under18 === true, allocation: Number(n.allocation) || 0
      })));
    }
    // Typed list expected by SubmitApplicationRequest; never stringify this array.
    payload.nomineeData = (state.nominees || []).map(n => ({
      nomName: String(n.name || '').trim(),
      nomRel: String(n.relationship || '').trim(),
      nomPhone: String(n.phone || '').trim() || null,
      nomIdNumber: String(n.idNumber || '').trim() || null
    }));
    payload.consentGiven       = true;
    payload.tcAccepted         = true;
    payload.countryId           = state.fields.countryId || '';
    payload.countyId            = state.fields.countyId || '';
    payload.cityId              = state.fields.cityId || '';
    payload.districtId          = state.fields.districtId || '';
    // Anti-fraud / verification results captured during onboarding.
    payload.emailVerified      = state.emailVerified === true;
    // These values are UI hints only. The Java backend MUST re-check stored KYC evidence/results before accepting submission.
    payload.documentVerificationId = state.documentVerificationId;
    payload.livenessVerificationId = state.livenessVerificationId;
    payload.faceVerifiedHint = state.livenessVerified === true;
    payload.faceMatchScoreHint = state.livenessScore;
    payload.ocrMatchesHint = state.ocrMatches === true;

    fd.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

    // File parts
    ['idFront','idBack','passport','signature','selfie'].forEach(p => {
      const file = state.files[p];
      if (file) { fd.append(p, file, file.name); console.debug(`[submit] ${p}: ${file.name} (${file.size}B)`); }
      else       { console.error(`[submit] Missing file: ${p}`); }
    });

    try {
      const submissionResponse = await Api.submit(fd);
      state.submissionStatus = 'SUBMITTED'; state.loading = false;
      state.draftStatus = 'COMPLETED';
      state.lastCompletedStep = Config.steps.length;
      await Store.saveDraft('APPLICATION_COMPLETED');
      try { sessionStorage.removeItem('sacco_draft_v3'); sessionStorage.removeItem('sacco_pending_payment_v1'); } catch(_){}
      UI.toast('Application submitted successfully!', 'success');
      setTimeout(() => UI.renderSuccess(), 800);
    } catch (err) {
      state.loading = false;
      state.submissionStatus = 'RETRY_PENDING';
      state.submissionMessage = 'Payment received, but application submission has not been confirmed. Retry submission without paying again. If the problem continues, contact support with your application reference.';
      Store.cacheDraft();
      console.error('[application submission failed]', {appRef:state.appRef, checkoutRequestId:state.checkoutRequestId, status:err.status, code:err.code});
      if (err.sessionInvalidated || state.authRequired) return;
      UI.toast(state.submissionMessage, 'warning'); UI.renderStep();
    }
  }

  const PaymentUI = (() => {
    let timerHandle = null;
    let countdownHandle = null;

    function open(amount, phone) {
      document.getElementById('s-modal-phone').textContent = phone || '—';
      document.getElementById('s-modal-amount').textContent = `KES ${Number(amount || 0).toLocaleString()}`;
      document.getElementById('s-payment-actions').style.display = 'none';
      document.getElementById('s-payment-message').textContent = 'Waiting for confirmation…';
      document.getElementById('s-payment-status').textContent = '';
      const modal = document.getElementById('s-pay-modal');
      modal.classList.remove('s-payment-failed','s-payment-success');
      modal.classList.add('open');
    }

    function close() {
      document.getElementById('s-pay-modal').classList.remove('open');
      stopTimers();
    }

    function stopTimers() {
      if (timerHandle) clearInterval(timerHandle);
      if (countdownHandle) clearInterval(countdownHandle);
      timerHandle = null;
      countdownHandle = null;
    }

    function message(text) {
      const el = document.getElementById('s-payment-message');
      if (el) el.textContent = text;
    }

    function status(text) {
      const el = document.getElementById('s-payment-status');
      if (el) el.textContent = text || '';
    }

    function showActions(show = true) {
      const el = document.getElementById('s-payment-actions');
      if (el) el.style.display = show ? 'flex' : 'none';
    }

    function countdown(ms) {
      const el = document.getElementById('s-payment-timer');
      const end = Date.now() + ms;
      if (countdownHandle) clearInterval(countdownHandle);
      const tick = () => {
        const remaining = Math.max(0, end - Date.now());
        const sec = Math.ceil(remaining / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        if (el) el.textContent = remaining > 0 ? `Automatic status checks remaining: ${mm}:${ss}` : 'Automatic status checks have paused.';
        if (remaining <= 0 && countdownHandle) { clearInterval(countdownHandle); countdownHandle = null; }
      };
      tick();
      countdownHandle = setInterval(tick, 1000);
    }

    function failed() { document.getElementById('s-pay-modal')?.classList.add('s-payment-failed'); }
    function success() { document.getElementById('s-pay-modal')?.classList.add('s-payment-success'); }
    return { open, close, stopTimers, message, status, showActions, countdown, failed, success };
  })();

  async function initiateStkPush(total) {
    const paymentPhone = (state.fields.paymentPhone || state.fields.phone || '').trim();
    const res = await Api.stkPush({
      phone: paymentPhone,
      amount: total,
      accountRef: state.appRef,
      description: 'Registration'
    });
    const checkoutRequestId = res.data?.checkoutRequestId;
    if (!checkoutRequestId) throw new Error('Payment initiation failed — no checkout ID returned.');

    state.checkoutRequestId = checkoutRequestId;
    state.paymentStartedAt = Date.now();
    state.paymentStatus = 'PENDING';
    state.paymentPending = true;
    state.paymentPollAttempts = 0;
    Store.startAutosave();
    state.paymentAmount = total;
    try {
      sessionStorage.setItem('sacco_pending_payment_v1', JSON.stringify({
        appRef: state.appRef,
        checkoutRequestId,
        amount: total,
        phone: paymentPhone,
        startedAt: state.paymentStartedAt
      }));
    } catch (_) {}
    return checkoutRequestId;
  }

  function submissionPreflight() {
    // Preserve the required-field rules in the supplied widget.
    for (const step of [2,3,4,5,6,7,8,9,10]) {
      // Submission must not re-run the National ID OCR / liveness match. That
      // verification is completed once on the Documents step; re-checking it
      // here forced paid applicants to re-verify on every resubmission.
      const result = Validate.step(step, state.fields, state.otpSent, state.files, state, { skipKycReverification: true });
      if (!result.ok) {
        state.errors = result.errors; state.step = step; state.loading = false;
        if (state.paymentStatus === 'COMPLETED') {
          state.submissionStatus = 'NEEDS_CORRECTION';
          state.submissionMessage = 'Payment received. Complete the highlighted details or re-upload the required documents, then retry submission. No further payment is required.';
        }
        Store.cacheDraft(); UI.renderStep();
        UI.toast(state.paymentStatus === 'COMPLETED'
          ? 'Payment received. Complete the highlighted details, then retry submission without paying again.'
          : 'Complete the highlighted details before making payment.', 'warning');
        return false;
      }
    }
    const total = Config.registrationFee + Config.sharesDeposit + (parseInt(state.fields.shareCount || Config.minShares,10) || Config.minShares) * Config.sharesCost;
    // A completed payment stays valid when it covers the current total. Fees
    // and share prices can change between attempts, so an application paid
    // under an older, higher schedule (e.g. KES 1,200) must not be blocked
    // just because today's configured total is lower (e.g. KES 650).
    if (state.paymentStatus === 'COMPLETED') {
      const paid = Number(state.paymentAmount);
      const paidKnown = Number.isFinite(paid) && paid > 0;
      if (paidKnown && paid < Number(total)) {
        state.loading = false;
        state.submissionStatus = 'NEEDS_CORRECTION';
        state.submissionMessage = `Your recorded payment (KES ${paid.toLocaleString()}) is below the current total (KES ${total.toLocaleString()}). Do not pay again; contact support with your application reference so the balance can be reviewed.`;
        Store.cacheDraft();
        UI.toast(state.submissionMessage, 'warning');
        return false;
      }
    }
    return true;
  }

  async function acceptCompletedPayment(result) {
    state.mpesaReceiptNumber = result.receipt;
    state.paymentStatus = 'COMPLETED'; state.paymentPending = false;
    state.paymentAmount = result.amount || state.paymentAmount;
    state.loading = false; state.submissionStatus = 'RETRY_PENDING';
    state.submissionMessage = 'Payment received. Your application is ready for submission.';
    Store.cacheDraft(); // Persist before autosave or any upload can fail.
    await Store.saveDraft('PAYMENT_COMPLETED');
    if (state.authRequired) return;
    PaymentUI.success(); PaymentUI.message('Payment received. No further payment is required.');
    PaymentUI.close(); await finalSubmit();
  }

  async function startOrResumePayment(total) {
    if (state.loadingPayment) return;
    if (!state.checkoutRequestId && !submissionPreflight()) return;
    if (!state.checkoutRequestId && !await Recovery.persistFiles()) { state.loading=false; UI.toast('We could not save your documents. Please retry before paying.','warning'); return; }
    state.loadingPayment = true;
    const generation = state.sessionGeneration;
    PaymentUI.open(state.paymentAmount || total, state.fields.paymentPhone || state.fields.phone);
    state.loading = true; UI.renderStep();
    try {
      if (!state.checkoutRequestId) {
        // A lost initiation response is ambiguous; don't automatically send a duplicate prompt.
        if (state.paymentStatus === 'INITIATION_UNKNOWN') {
          PaymentUI.message('A previous payment request could not be confirmed.');
          PaymentUI.status('Do not send another payment. Contact support with your application reference.');
          PaymentUI.showActions(true); return;
        }
        PaymentUI.message('Sending M-Pesa payment request…');
        try { await initiateStkPush(total); Store.cacheDraft(); }
        catch (error) {
          state.paymentStatus = 'INITIATION_UNKNOWN'; Store.cacheDraft(); throw error;
        }
      }
      PaymentUI.message('Checking your existing M-Pesa payment…');
      PaymentUI.status('Do not send another payment while this is being checked.');
      const result = await pollPaymentStatus(state.checkoutRequestId, Config.payment.pollTimeoutMs);
      if (generation !== state.sessionGeneration) return;
      await acceptCompletedPayment(result);
    } catch (err) {
      if (generation !== state.sessionGeneration || err.sessionInvalidated || state.authRequired) return;
      if (state.paymentStatus === 'COMPLETED') {
        PaymentUI.message('Payment was previously confirmed. We could not complete submission.');
        PaymentUI.status('Do not pay again. Contact support if this continues.');
      } else if (err.paymentFailed) {
        state.paymentStatus = 'FAILED'; state.paymentPending = false;
        PaymentUI.failed(); PaymentUI.message('This payment attempt was not completed.');
        PaymentUI.status(err.message);
      } else if (state.paymentStatus === 'COMPLETED') {
        PaymentUI.message('Payment received. Application submission needs another attempt.');
        PaymentUI.status('Do not pay again. Close this message and retry submission.');
      } else {
        if (state.paymentStatus !== 'INITIATION_UNKNOWN') state.paymentStatus = 'PENDING';
        state.paymentPending = true;
        PaymentUI.message('Payment confirmation is still pending.');
        PaymentUI.status('If money was deducted, do not pay again. Use Check payment again or contact support.');
      }
      Store.cacheDraft(); await Store.saveDraft('PAYMENT_RECOVERY');
      PaymentUI.showActions(true);
    } finally {
      state.loadingPayment = false; state.loading = false;
      PaymentUI.stopTimers(); UI.renderStep();
    }
  }

  async function checkPaymentAgain() {
    if (!state.checkoutRequestId) {
      UI.toast('No payment reference is available to check. If money was deducted, contact support with your application reference.', 'warning'); return;
    }
    await startOrResumePayment(state.paymentAmount || state._computedPaymentTotal);
  }

  async function sendNewStkPrompt() {
    if (state.loading || state.loadingPayment) return;
    if (state.paymentStatus === 'COMPLETED') { await checkPaymentAgain(); return; }
    if (!state.checkoutRequestId) {
      if (state.paymentStatus === 'INITIATION_UNKNOWN') {
        UI.toast('The previous request needs checking. Contact support before sending another payment.', 'warning'); return;
      }
      await startOrResumePayment(state._computedPaymentTotal); return;
    }
    // Reconcile even a previously FAILED attempt before allowing a new STK.
    try {
      state.loading = true;
      const res = await Api.pollPayment(state.checkoutRequestId);
      const data = res?.data || res;
      const status = String(data.status || '').toUpperCase();
      if (['COMPLETED','SUCCESS'].includes(status)) {
        if (!data.mpesaReceiptNumber) throw new Error('Your payment confirmation is incomplete. Contact support; do not pay again.');
        await acceptCompletedPayment({receipt:data.mpesaReceiptNumber, amount:Number(data.amount)}); return;
      }
      if (!['FAILED','CANCELLED','DECLINED'].includes(status)) {
        UI.toast('Your previous payment is still awaiting confirmation. Do not pay again; check its status later.', 'warning'); return;
      }
      if (!confirm('The server reports that the previous attempt failed. If money was deducted, cancel and contact support. Send a new M-Pesa prompt?')) return;
      state.previousPaymentAttempts = [...(state.previousPaymentAttempts || []), {checkoutRequestId:state.checkoutRequestId, status}];
      state.checkoutRequestId = null; state.paymentStatus = null; state.paymentPending = false;
      state.mpesaReceiptNumber = null; state.paymentPollAttempts = 0; Store.cacheDraft();
    } catch (err) {
      if (!err.sessionInvalidated) UI.toast('We could not check the previous payment. Do not pay again until it has been confirmed.', 'warning');
      return;
    } finally { state.loading = false; }
    await startOrResumePayment(state._computedPaymentTotal || state.paymentAmount);
  }

  async function pollPaymentStatus(checkoutRequestId, timeoutMs = Config.payment.pollTimeoutMs) {
    const startedAt = Date.now(), generation = state.sessionGeneration;
    const maxAttempts = Math.min(Config.payment.maxPollAttempts, Math.max(1, Math.ceil(timeoutMs / Config.payment.pollIntervalMs)));
    state.paymentPollAttempts = 0; PaymentUI.stopTimers(); PaymentUI.countdown(timeoutMs);
    while (!state.authRequired && generation === state.sessionGeneration && Date.now()-startedAt < timeoutMs && state.paymentPollAttempts < maxAttempts) {
      state.paymentPollAttempts++;
      try {
        const res = await Api.pollPayment(checkoutRequestId), data = res?.data || res;
        if (generation !== state.sessionGeneration) throw SessionManager.sessionError();
        const status = String(data.status || 'PENDING').toUpperCase();
        if (['COMPLETED','SUCCESS'].includes(status)) {
          if (!data.mpesaReceiptNumber) throw new Error('Payment confirmation is incomplete. Please check again; do not pay again.');
          return {status:'COMPLETED', receipt:data.mpesaReceiptNumber, amount:Number(data.amount)};
        }
        if (['FAILED','CANCELLED','DECLINED'].includes(status)) {
          const error = new Error(MPESA_CODES[String(data.resultCode)] || 'This payment attempt was not completed. If money was deducted, contact support before retrying.');
          error.paymentFailed = true; throw error;
        }
      } catch (err) {
        if (err.paymentFailed || err.sessionInvalidated) throw err;
        console.warn('[payment check]', {status:err.status, code:err.code});
      }
      await new Promise(resolve => setTimeout(resolve, Math.min(Config.payment.pollIntervalMs, Math.max(0,timeoutMs-(Date.now()-startedAt)))));
    }
    PaymentUI.stopTimers();
    if (generation !== state.sessionGeneration || state.authRequired) throw SessionManager.sessionError();
    const error = new Error('Automatic checks have paused. Payment may still complete. Check again without sending another prompt.');
    error.paymentTimeout = true; // A timeout is NOT a backend-confirmed failure.
    throw error;
  }

  const MPESA_CODES = {
    '1':'Insufficient M-Pesa balance.','1032':'Payment was cancelled.','1037':'No PIN entered.','2001':'Incorrect PIN.','9999':'M-Pesa service error — try again.'
  };

  async function paymentBack() {
    PaymentUI.stopTimers();
    state.loading = false;
    // A back action never deletes the draft or the payment transaction.
    // If the payment is still pending, retain its checkoutRequestId so it can be checked later.
    await Store.saveDraft('PAYMENT_BACK');
    PaymentUI.close();
    state.errors = {};
    state.step = Math.max(1, Config.steps.length - 1);
    Store.markStepStarted(state.step);
    UI.renderStepper();
    UI.renderStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initTcModal() {
    document.getElementById('s-tc-close')?.addEventListener('click',   () => document.getElementById('s-tc-modal').classList.remove('open'));
    document.getElementById('s-tc-decline')?.addEventListener('click', () => { state.tcAccepted = false; const cb = document.getElementById('tcCheckbox'); if(cb) cb.checked=false; document.getElementById('s-tc-modal').classList.remove('open'); });
    document.getElementById('s-tc-accept')?.addEventListener('click',  () => {
      state.tcAccepted = true;
      document.getElementById('s-tc-modal').classList.remove('open');
      const cb = document.getElementById('tcCheckbox');
      if (cb) cb.checked = true;
      UI.toast('Terms & Conditions accepted ✓', 'success');
    });
    document.getElementById('s-tc-modal')?.addEventListener('click', e => { if(e.target === document.getElementById('s-tc-modal')) document.getElementById('s-tc-modal').classList.remove('open'); });
  }

  function loadPendingPayment() {
    try {
      const raw = sessionStorage.getItem('sacco_pending_payment_v1');
      if (!raw) return false;
      const pending = JSON.parse(raw);
      if (!pending?.checkoutRequestId) return false;
      if (pending.appRef !== state.appRef) return false;
      if (state.paymentStatus === 'COMPLETED') return true;
      state.checkoutRequestId = pending.checkoutRequestId;
      state.paymentAmount = Number(pending.amount || 0) || null;
      state.paymentStartedAt = pending.startedAt || null;
      state.paymentStatus = 'PENDING';
      state.paymentPending = true;
      state.step = Config.steps.length;
      return true;
    } catch (_) { return false; }
  }

  function init() {
    // Resume in-progress work instead of restarting: keep the local draft so a
    // refresh (same tab) continues exactly where the member left off, including
    // the step they were on. The authenticated session token is persisted only
    // in this tab's sessionStorage and never on the server.
    let storedRaw = null;
    try { storedRaw = sessionStorage.getItem('sacco_draft_v3'); } catch (_) {}
    let pendingRaw = null;
    try { pendingRaw = sessionStorage.getItem('sacco_pending_payment_v1'); } catch (_) {}
    Store.resetSession(false);
    if (pendingRaw) { try { sessionStorage.setItem('sacco_pending_payment_v1', pendingRaw); } catch (_) {} }
    if (storedRaw) {
      try { sessionStorage.setItem('sacco_draft_v3', storedRaw); } catch (_) {}
      Store.loadDraft();
    }
    const hasPendingPayment = !!state.checkoutRequestId || loadPendingPayment();
    if (state.sessionToken) {
      try {
        const part = state.sessionToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
        const claims = JSON.parse(atob(part));
        if (claims.exp && claims.exp * 1000 <= Date.now()) {
          state.resumeStep = state.resumeStep || state.step;
          state.recoveryOwner = {channel:state.channel, contact:String(state.channel === 'email' ? state.fields.email : state.fields.phone).trim().toLowerCase()};
          state.authRequired = true;
        }
      } catch (_) { /* Backend remains the authority for token validity. */ }
    }
    if (hasPendingPayment && !state.sessionToken && !state.authRequired) {
      state.resumeStep = state.step; state.recoveryOwner = {channel:state.channel, contact:String(state.channel === 'email' ? state.fields.email : state.fields.phone).trim().toLowerCase()}; state.authRequired = true;
    }
    if (state.authRequired) { state.sessionToken = null; state.verified = false; state.step = 1; }
    if (state.submissionStatus === 'SUBMITTING') state.submissionStatus = 'RETRY_PENDING';
    document.getElementById('s-ref-display').textContent = `Ref: ${state.appRef}`;
    UI.renderStepper();
    UI.renderStep();
    SessionActivity.start();
    UI.hideSessionExpired();
    UI.hideSessionWarning();
    initTcModal();
    if (hasPendingPayment) {
      UI.toast('A pending M-Pesa payment was found. You can check its status without sending another prompt.', 'warning');
    }

    document.getElementById('s-next-btn').addEventListener('click', handleNext);
    document.getElementById('s-home-btn')?.addEventListener('click',()=>{ if(state.sessionInvalidated){SessionManager.startOver();return;} if(confirm('Start a new application? The current registration progress will be cleared.')) SessionManager.startOver(); });
    document.getElementById('s-session-new-btn')?.addEventListener('click',()=>SessionManager.startOver());
    document.getElementById('s-session-continue-btn')?.addEventListener('click',()=>SessionManager.continueSession());
    ['pointerdown','keydown','touchstart'].forEach(e=>document.addEventListener(e,()=>SessionActivity.touch(),{passive:true}));
    document.getElementById('s-check-payment-btn')?.addEventListener('click', checkPaymentAgain);
    document.getElementById('s-new-stk-btn')?.addEventListener('click', sendNewStkPrompt);
    document.getElementById('s-payment-back-btn')?.addEventListener('click', paymentBack);

    let inputSaveTimer;
    ['input','change'].forEach(event => document.getElementById('s-body').addEventListener(event, () => {
      if (state.sessionInvalidated) return;
      harvest(); Store.cacheDraft();
      clearTimeout(inputSaveTimer);
      inputSaveTimer = setTimeout(() => Store.saveDraft('INPUT_AUTOSAVE'), 1500);
    }));
    window.addEventListener('pagehide', () => { if (!state.sessionInvalidated) { harvest(); Store.cacheDraft(); } });

    setInterval(async () => {
      if (!state.sessionInvalidated && state.sessionToken && state.autosaveEnabled && state.step > 0 && !state.loading) {
        harvest();
        await Store.saveDraft('PERIODIC_AUTOSAVE');
      }
    }, Config.draft.autosaveIntervalMs);
    document.getElementById('s-back-btn').addEventListener('click', async () => {
      harvest();
      await Store.saveDraft('BACK_NAVIGATION');
      state.step--; state.errors = {}; Store.markStepStarted(state.step); UI.renderStepper(); UI.renderStep();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('s-draft-btn').addEventListener('click', async () => {
      harvest();
      const saved = await Store.saveDraft('MANUAL_SAVE');
      const msg = document.getElementById('s-draft-msg');
      msg.textContent = saved ? 'Saved ✓' : 'Saved in this tab; server sync pending';
      msg.classList.add('show');
      setTimeout(() => msg.classList.remove('show'), 2500);
    });
    if (state.sessionToken && state.draftId && !state.authRequired) {
      Recovery.restore(state.draftId).catch(()=>UI.toast('Saved documents could not be restored. Use Resume a saved application or upload the documents again.','warning'));
    }

  }

  return { init };
})();

export { App, Api, Store, Config, UI, Validate, Recovery, SessionManager, SessionActivity, LocationData, captureToken, customerDisplayMessage, ensureNominees, collectNominees };