"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Lang = "EN" | "AM";

const translations = {
  EN: {
    // Brand & Nav
    appName: "Digital Bolo",
    appSubtitle: "DVLCA & AATMA Compliance System",
    navOfficer: "Officer Lookup",
    navCenter: "Bolo Center",
    navAdmin: "Bureau Dashboard",
    navApprovals: "Approvals Queue",
    navWallet: "My Bolo Wallet",
    signOut: "Sign Out",
    signedInAs: "Signed in as",
    // Roles
    roleAdmin: "Transport Bureau Admin",
    roleBoloStaff: "Bolo Center Staff",
    roleOfficer: "Traffic Police Officer",
    roleOwner: "Vehicle Owner / Driver",
    // Common
    loading: "Loading...",
    search: "Search",
    submit: "Submit",
    cancel: "Cancel",
    close: "Close",
    notes: "Notes",
    status: "Status",
    actions: "Actions",
    plateNumber: "Plate Number",
    plateCode: "Plate Code",
    chassisNumber: "Chassis Number",
    engineNumber: "Engine Number",
    makeModel: "Make & Model",
    year: "Year",
    vehicleType: "Vehicle Type",
    owner: "Owner",
    center: "Inspection Center",
    subCity: "Sub-City",
    certificateNo: "Certificate No.",
    issuedDate: "Issued Date",
    expiryDate: "Expiry Date",
    inspectionDate: "Inspection Date",
    daysRemaining: "Days Remaining",
    daysOverdue: "Days Overdue",
    noData: "No records found.",
    // Status Badges
    statusValid: "VALID",
    statusExpiringSoon: "EXPIRING SOON",
    statusExpired: "EXPIRED",
    statusNone: "NO RECORD",
    statusPending: "PENDING",
    statusApproved: "APPROVED",
    statusHold: "HOLD",
    statusRejected: "REJECTED",
    statusPass: "PASS",
    statusFail: "FAIL",
    statusActive: "Active",
    statusSuspended: "Suspended",
    // Login
    loginTitle: "Sign in to Digital Bolo",
    loginSubtitle: "Addis Ababa Vehicle Technical Inspection & Roadside Verification",
    email: "Email Address",
    password: "Password",
    signIn: "Sign In",
    signingIn: "Signing in...",
    demoAccountsTitle: "Thesis Demo Quick-Fill Accounts",
    demoAccountsDesc: "Click any role below to auto-fill credentials (Password: Demo@1234).",
    demoAdmin: "Bureau Admin",
    demoStaff: "Bolo Center Staff",
    demoOfficer: "Traffic Officer",
    demoOwner1: "Driver (Valid + Expiring)",
    demoOwner2: "Driver (Expired + Pending)",
    // Officer (/officer)
    officerTitle: "Roadside Bolo Verification",
    officerSubtitle: "Instant plate or QR code compliance check (Read-Only)",
    enterPlatePlaceholder: "Enter plate e.g. AA-2-A12345",
    verifyPlateBtn: "Verify Plate",
    scanQrBtn: "Scan QR Code",
    scannerTitle: "Scan Driver Digital Bolo QR",
    scannerHint: "Point camera at the QR code on the driver's Digital Bolo Wallet.",
    scannerError: "Unable to access camera. Please check permissions or enter plate manually.",
    bannerGreenTitle: "COMPLIANT — VALID BOLO",
    bannerAmberTitle: "WARNING — EXPIRING SOON",
    bannerRedExpiredTitle: "NON-COMPLIANT — EXPIRED BOLO",
    bannerRedNoRecordTitle: "NON-COMPLIANT — NO VALID RECORD",
    tmaReminderTitle: "AATMA Enforcement Protocol (Read-Only)",
    tmaReminderText:
      "This system provides Bolo verification only. For expired, missing, or suspected counterfeit stickers, apply standard AATMA tablet/paper enforcement protocols.",
    quickTestPlates: "Demo Plates:",
    // Center (/center)
    centerTitle: "Bolo Technical Inspection Submission",
    centerSubtitle: "Look up vehicle by plate and record 6-point mechanical & emission results",
    lookupVehicle: "Look Up Vehicle",
    selectCenter: "Inspection Center",
    sixPointChecklist: "6-Point Technical Inspection Checklist",
    checkBrake: "1. Braking System",
    checkLights: "2. Lights & Signals",
    checkSusp: "3. Suspension & Steering",
    checkAlign: "4. Wheel Alignment",
    checkEmiss: "5. Exhaust Emissions",
    checkChassis: "6. Chassis & Body Integrity",
    livePreviewTitle: "Live Submission Preview",
    previewPassDesc:
      "All 6 checks PASSED. Inspection will be submitted to Transport Bureau as PENDING approval.",
    previewFailDesc:
      "One or more checks FAILED. Overall result will be FAIL and approval status REJECTED (repair notes saved).",
    notesPlaceholder: "Optional inspector notes or repair remarks...",
    submitToBureau: "Submit Directly to Transport Bureau",
    submitting: "Submitting...",
    recentInspections: "Recent Center Submissions",
    // Approvals (/admin/approvals)
    approvalsTitle: "Transport Bureau Bolo Approval Queue",
    approvalsSubtitle: "Verify 20-day test validity and clearance receipt before issuing Digital Bolo",
    filterPendingHold: "Pending & Hold",
    filterAll: "All",
    filterApproved: "Approved",
    filterRejected: "Rejected",
    daysElapsed: "Days Elapsed",
    expired20DaysBadge: "> 20 Days (Expired Report)",
    within20DaysBadge: "Within 20-Day Window",
    clearanceReceiptLabel: "Clearance Receipt Ref",
    clearanceReceiptPlaceholder: "e.g. REC-2026-8841",
    approveBtn: "Approve & Issue Bolo",
    holdBtn: "Put on Hold",
    rejectBtn: "Reject",
    // Wallet (/wallet)
    walletTitle: "Driver Digital Bolo Wallet",
    walletSubtitle: "Official digital technical inspection certificate, QR verification & alerts",
    digitalBoloCard: "ADDIS ABABA DIGITAL BOLO",
    dvlcaHeader: "DVLCA • Transport Bureau",
    scanToVerify: "Scan QR to Verify",
    daysLeftLabel: "Days Left",
    daysOverdueLabel: "Days Overdue",
    noActiveCert: "No Active Certificate",
    alertsInboxTitle: "Expiry & Issuance Alerts",
    markAllRead: "Mark All Read",
    unread: "Unread",
    inspectionHistoryTitle: "Inspection History",
    // Admin (/admin)
    adminTitle: "Transport Bureau Compliance Dashboard",
    adminSubtitle: "City-wide Bolo compliance analytics, alert automation & registry management",
    exportCsv: "Export CSV",
    printPdf: "Print / Save PDF",
    runAlertScan: "Run Expiry Alert Scan",
    scanningAlerts: "Scanning...",
    totalVehicles: "Total Vehicles",
    activeValid: "Active (Valid)",
    expiringSoon30: "Expiring Soon (≤30d)",
    expiredCount: "Expired",
    pendingApprovals: "Pending Approvals",
    tabOverview: "Compliance Reports",
    tabCenters: "Bolo Centers",
    tabVehicles: "Vehicles",
    tabUsers: "User Accounts",
    complianceByCenter: "Compliance Breakdown by Bolo Center",
    complianceBySubCity: "Compliance Breakdown by Sub-City",
    addCenter: "Register Bolo Center",
    addVehicle: "Register Vehicle",
    addUser: "Create User Account",
    centerName: "Center Name",
    accreditationCode: "Accreditation Code",
    address: "Address",
    phone: "Phone Number",
    fullName: "Full Name",
    role: "Role",
    nationalId: "National ID",
    woreda: "Woreda",
    selectOwner: "Select Vehicle Owner",
    make: "Make",
    model: "Model",
  },
  AM: {
    // Brand & Nav
    appName: "ዲጂታል ቦሎ",
    appSubtitle: "የአሽከርካሪና ተሽከርካሪ ፈቃድና ቁጥጥር ባለስልጣን",
    navOfficer: "የትራፊክ ፖሊስ ፍተሻ",
    navCenter: "የቦሎ ምርመራ ማዕከል",
    navAdmin: "የትራንስፖርት ቢሮ ዳሽቦርድ",
    navApprovals: "የማጽደቂያ ወረፋ",
    navWallet: "የእኔ ዲጂታል ቦሎ",
    signOut: "ውጣ",
    signedInAs: "የገቡት በ",
    // Roles
    roleAdmin: "የትራንስፖርት ቢሮ አስተዳዳሪ",
    roleBoloStaff: "የቦሎ ማዕከል ባለሙያ",
    roleOfficer: "የትራፊክ ፖሊስ መኮንን",
    roleOwner: "የተሽከርካሪ ባለቤት / አሽከርካሪ",
    // Common
    loading: "በመጫን ላይ...",
    search: "ፈልግ",
    submit: "አስገባ",
    cancel: "ሰርዝ",
    close: "ዝጋ",
    notes: "ማስታወሻ",
    status: "ሁኔታ",
    actions: "እርምጃዎች",
    plateNumber: "የሰሌዳ ቁጥር",
    plateCode: "የሰሌዳ ኮድ",
    chassisNumber: "የሻሲ ቁጥር",
    engineNumber: "የሞተር ቁጥር",
    makeModel: "ዓይነት እና ሞዴል",
    year: "ዓመተ ምህረት",
    vehicleType: "የተሽከርካሪ ዓይነት",
    owner: "ባለቤት",
    center: "የምርመራ ማዕከል",
    subCity: "ክፍለ ከተማ",
    certificateNo: "የምስክር ወረቀት ቁጥር",
    issuedDate: "የተሰጠበት ቀን",
    expiryDate: "የሚያበቃበት ቀን",
    inspectionDate: "የምርመራ ቀን",
    daysRemaining: "የቀሩት ቀናት",
    daysOverdue: "ያለፉት ቀናት",
    noData: "ምንም መዝገብ አልተገኘም።",
    // Status Badges
    statusValid: "ትክክለኛ",
    statusExpiringSoon: "በቅርቡ ያበቃል",
    statusExpired: "ጊዜው አልፏል",
    statusNone: "መዝገብ የለም",
    statusPending: "በመጠባበቅ ላይ",
    statusApproved: "የጸደቀ",
    statusHold: "የተያዘ",
    statusRejected: "ውድቅ የተደረገ",
    statusPass: "አልፏል",
    statusFail: "ወድቋል",
    statusActive: "ንቁ",
    statusSuspended: "የታገደ",
    // Login
    loginTitle: "ወደ ዲጂታል ቦሎ ይግቡ",
    loginSubtitle: "የአዲስ አበባ የተሽከርካሪ ቴክኒክ ምርመራ እና የመንገድ ዳር ማረጋገጫ",
    email: "ኢሜይል",
    password: "የይለፍ ቃል",
    signIn: "ግባ",
    signingIn: "በመግባት ላይ...",
    demoAccountsTitle: "የማሳያ (Demo) መለያዎች",
    demoAccountsDesc: "መለያውን በቀላሉ ለመሙላት ከታች ያለውን ሚና ይጫኑ (የይለፍ ቃል: Demo@1234)።",
    demoAdmin: "የቢሮ አስተዳዳሪ",
    demoStaff: "የቦሎ ማዕከል ባለሙያ",
    demoOfficer: "የትራፊክ ፖሊስ",
    demoOwner1: "አሽከርካሪ (ትክክለኛ + የሚያበቃ)",
    demoOwner2: "አሽከርካሪ (ያለፈ + በመጠባበቅ ላይ)",
    // Officer (/officer)
    officerTitle: "የመንገድ ዳር ቦሎ ማረጋገጫ",
    officerSubtitle: "በሰሌዳ ቁጥር ወይም በQR ኮድ ፈጣን ፍተሻ (ለንባብ ብቻ)",
    enterPlatePlaceholder: "የሰሌዳ ቁጥር ያስገቡ (ምሳሌ AA-2-A12345)",
    verifyPlateBtn: "ሰሌዳ አረጋግጥ",
    scanQrBtn: "QR ኮድ ስካን አድርግ",
    scannerTitle: "የአሽከርካሪውን ዲጂታል ቦሎ QR ስካን ያድርጉ",
    scannerHint: "ካሜራውን በአሽከርካሪው ዲጂታል ቦሎ QR ኮድ ላይ ያነጣጥሩ።",
    scannerError: "ካሜራውን መክፈት አልተቻለም። እባክዎ ፈቃድ ያረጋግጡ ወይም ሰሌዳውን በእጅ ያስገቡ።",
    bannerGreenTitle: "ህጋዊ — ትክክለኛ ቦሎ",
    bannerAmberTitle: "ማስጠንቀቂያ — በቅርቡ ጊዜው ያበቃል",
    bannerRedExpiredTitle: "ህጋዊ ያልሆነ — ጊዜው ያለፈበት ቦሎ",
    bannerRedNoRecordTitle: "ህጋዊ ያልሆነ — የጸደቀ መዝገብ የለም",
    tmaReminderTitle: "የTMA የህግ ማስከበር መመሪያ (ለንባብ ብቻ)",
    tmaReminderText:
      "ይህ ሥርዓት የቦሎ ማረጋገጫ ብቻ ይሰጣል። ጊዜው ላለፈበት፣ ለሌለው ወይም ለተጠረጠረ ሐሰተኛ ቦሎ መደበኛ የAATMA ታብሌት/የወረቀት እርምጃ ይውሰዱ።",
    quickTestPlates: "የሙከራ ሰሌዳዎች:",
    // Center (/center)
    centerTitle: "የቦሎ ቴክኒክ ምርመራ ማስገቢያ",
    centerSubtitle: "ተሽከርካሪውን በሰሌዳ ፈልገው ባለ 6-ነጥብ የቴክኒክ ምርመራ ውጤት ያስገቡ",
    lookupVehicle: "ተሽከርካሪ ፈልግ",
    selectCenter: "የምርመራ ማዕከል",
    sixPointChecklist: "ባለ 6-ነጥብ የቴክኒክ ምርመራ ዝርዝር",
    checkBrake: "1. የፍሬን ሥርዓት",
    checkLights: "2. መብራቶች እና ምልክቶች",
    checkSusp: "3. እገዳ (Suspension) እና መሪ",
    checkAlign: "4. የጎማ አሰላለፍ (Alignment)",
    checkEmiss: "5. የጭስ ልቀት (Emissions)",
    checkChassis: "6. የሻሲ እና የአካል ጥንካሬ",
    livePreviewTitle: "የምርመራ ውጤት ቅድመ-እይታ",
    previewPassDesc:
      "ሁሉም 6 ነጥቦች አልፈዋል። ምርመራው ወደ ትራንስፖርት ቢሮ 'በመጠባበቅ ላይ' ተብሎ ይላካል።",
    previewFailDesc:
      "አንድ ወይም ከዚያ በላይ ነጥቦች ወድቀዋል። ውጤቱ 'ወድቋል' እና 'ውድቅ የተደረገ' ተብሎ ይመዘገባል።",
    notesPlaceholder: "የባለሙያ ማስታወሻ ወይም የጥገና አስተያየት...",
    submitToBureau: "በቀጥታ ወደ ትራንስፖርት ቢሮ ላክ",
    submitting: "በመላክ ላይ...",
    recentInspections: "የቅርብ ጊዜ የማዕከል ምርመራዎች",
    // Approvals (/admin/approvals)
    approvalsTitle: "የትራንስፖርት ቢሮ የቦሎ ማጽደቂያ ወረፋ",
    approvalsSubtitle: "ዲጂታል ቦሎ ከመስጠትዎ በፊት የ20 ቀን ገደብ እና የክፍያ ደረሰኝ ያረጋግጡ",
    filterPendingHold: "በመጠባበቅ ላይ እና የተያዙ",
    filterAll: "ሁሉም",
    filterApproved: "የጸደቁ",
    filterRejected: "ውድቅ የተደረጉ",
    daysElapsed: "ያለፉት ቀናት",
    expired20DaysBadge: "> 20 ቀናት (ጊዜው ያለፈበት ሪፖርት)",
    within20DaysBadge: "በ20 ቀናት ገደብ ውስጥ",
    clearanceReceiptLabel: "የክሊራንስ ደረሰኝ ቁጥር",
    clearanceReceiptPlaceholder: "ምሳሌ REC-2026-8841",
    approveBtn: "አጽድቅ እና ቦሎ ስጥ",
    holdBtn: "አቆይ (Hold)",
    rejectBtn: "ውድቅ አድርግ",
    // Wallet (/wallet)
    walletTitle: "የአሽከርካሪ ዲጂታል ቦሎ ቦርሳ",
    walletSubtitle: "ኦፊሴላዊ የዲጂታል ቦሎ የምስክር ወረቀት፣ QR ማረጋገጫ እና ማሳሰቢያዎች",
    digitalBoloCard: "የአዲስ አበባ ዲጂታል ቦሎ",
    dvlcaHeader: "አተፈቁባ • ትራንስፖርት ቢሮ",
    scanToVerify: "ለማረጋገጥ QR ስካን ያድርጉ",
    daysLeftLabel: "የቀሩት ቀናት",
    daysOverdueLabel: "ያለፉት ቀናት",
    noActiveCert: "ንቁ የምስክር ወረቀት የለም",
    alertsInboxTitle: "የማብቂያ እና የመስጠት ማሳሰቢያዎች",
    markAllRead: "ሁሉንም የተነበበ አድርግ",
    unread: "ያልተነበበ",
    inspectionHistoryTitle: "የምርመራ ታሪክ",
    // Admin (/admin)
    adminTitle: "የትራንስፖርት ቢሮ የብቃት ማረጋገጫ ዳሽቦርድ",
    adminSubtitle: "የከተማ አቀፍ ቦሎ ተገዢነት ሪፖርት፣ የማሳሰቢያ ፍተሻ እና መዝገብ አስተዳደር",
    exportCsv: "CSV አውርድ",
    printPdf: "አትም / PDF አስቀምጥ",
    runAlertScan: "የማብቂያ ማሳሰቢያ ፍተሻ አሂድ",
    scanningAlerts: "በመፈተሽ ላይ...",
    totalVehicles: "ጠቅላላ ተሽከርካሪዎች",
    activeValid: "ንቁ (ትክክለኛ)",
    expiringSoon30: "በቅርቡ የሚያበቁ (≤30 ቀናት)",
    expiredCount: "ጊዜያቸው ያለፈ",
    pendingApprovals: "የሚጸድቁ ምርመራዎች",
    tabOverview: "የተገዢነት ሪፖርቶች",
    tabCenters: "የቦሎ ማዕከላት",
    tabVehicles: "ተሽከርካሪዎች",
    tabUsers: "የተጠቃሚ መለያዎች",
    complianceByCenter: "በቦሎ ማዕከል የተከፋፈለ ሪፖርት",
    complianceBySubCity: "በክፍለ ከተማ የተከፋፈለ ሪፖርት",
    addCenter: "አዲስ የቦሎ ማዕከል መዝግብ",
    addVehicle: "አዲስ ተሽከርካሪ መዝግብ",
    addUser: "አዲስ ተጠቃሚ ፍጠር",
    centerName: "የማዕከሉ ስም",
    accreditationCode: "የእውቅና ኮድ",
    address: "አድራሻ",
    phone: "ስልክ ቁጥር",
    fullName: "ሙሉ ስም",
    role: "ሚና",
    nationalId: "ብሔራዊ መታወቂያ",
    woreda: "ወረዳ",
    selectOwner: "የተሽከርካሪ ባለቤት ይምረጡ",
    make: "አምራች",
    model: "ሞዴል",
  },
} as const;

export type TranslationKey = keyof typeof translations.EN;

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = "digital_bolo_lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("EN");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "AM" || saved === "EN") {
        queueMicrotask(() => setLangState(saved));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleLang = () => {
    setLang(lang === "EN" ? "AM" : "EN");
  };

  const t = (key: TranslationKey): string => {
    return translations[lang][key] ?? translations.EN[key];
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
