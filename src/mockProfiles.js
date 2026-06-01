// ─────────────────────────────────────────────────────────────────────────
// TEST-ONLY mock profiles (10 male + 10 female).
//
// These are used by home.jsx ONLY as a fallback when the real backend
// (/api/profiles) returns nothing or is unreachable — e.g. while the
// MongoDB Atlas IP allowlist isn't configured. As soon as the API returns
// real data, these are ignored. Safe to delete once the backend is live.
// ─────────────────────────────────────────────────────────────────────────

// Build a date-of-birth `age` years before a fixed reference date.
// (Fixed reference keeps ages stable and avoids relying on "today".)
function dobForAge(age) {
  const refYear = 2026;
  return `${refYear - age}-06-15`;
}

function avatar(name, gender) {
  const bg = gender === "Male" ? "1a6ea8" : "c0392b";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=fff&size=280`;
}

// Compact spec: [name, age, caste, motherTongue, maritalStatus, nativity, education, job]
const MALE_SPECS = [
  ["Arun Kumar",      29, "Mudaliar",  "Tamil",     "Single",           "Chennai",     "B.E (CSE)",        "Software Engineer"],
  ["Vignesh R",       31, "Naidu",     "Telugu",    "Single",           "Coimbatore",  "MBA",              "Bank Manager"],
  ["Karthik S",       28, "Chettiar",  "Tamil",     "Single",           "Madurai",     "B.Com",            "Accountant"],
  ["Suresh Babu",     34, "Pillai",    "Tamil",     "Divorce",          "Trichy",      "M.Sc (Physics)",   "Lecturer"],
  ["Rajesh Kannan",   30, "Gounder",   "Tamil",     "Single",           "Salem",       "B.Tech (Mech)",    "Design Engineer"],
  ["Mohan Raj",       33, "Mudaliar",  "Tamil",     "Widow",            "Chennai",     "MBBS",             "Doctor"],
  ["Praveen Kumar",   27, "Naidu",     "Telugu",    "Single",           "Vellore",     "B.E (ECE)",        "Network Engineer"],
  ["Dinesh Kumar",    32, "Chettiar",  "Tamil",     "Single",           "Tirunelveli", "CA",               "Chartered Accountant"],
  ["Saravanan M",     35, "Pillai",    "Tamil",     "Awaiting Divorce", "Thanjavur",   "B.A (Economics)",  "Civil Servant"],
  ["Hari Prasad",     29, "Gounder",   "Tamil",     "Single",           "Erode",       "M.Tech (IT)",      "Project Lead"],
];

const FEMALE_SPECS = [
  ["Priya Dharshini", 26, "Mudaliar",  "Tamil",     "Single",           "Chennai",     "B.E (CSE)",        "Software Developer"],
  ["Divya Lakshmi",   25, "Naidu",     "Telugu",    "Single",           "Coimbatore",  "B.Sc (Nursing)",   "Staff Nurse"],
  ["Sneha R",         27, "Chettiar",  "Tamil",     "Single",           "Madurai",     "M.Com",            "Auditor"],
  ["Kavya S",         24, "Pillai",    "Tamil",     "Single",           "Trichy",      "B.Ed",             "School Teacher"],
  ["Meena Kumari",    29, "Gounder",   "Tamil",     "Divorce",          "Salem",       "MBA (HR)",         "HR Executive"],
  ["Anitha Rani",     28, "Mudaliar",  "Tamil",     "Single",           "Chennai",     "MBBS",             "Doctor"],
  ["Deepa Shree",     26, "Naidu",     "Telugu",    "Single",           "Vellore",     "B.Arch",           "Architect"],
  ["Lakshmi Priya",   30, "Chettiar",  "Tamil",     "Widow",            "Tirunelveli", "M.Sc (Chemistry)", "Research Associate"],
  ["Swathi M",        25, "Pillai",    "Tamil",     "Single",           "Thanjavur",   "B.Com (CA)",       "Accounts Executive"],
  ["Revathi K",       27, "Gounder",   "Tamil",     "Awaiting Divorce", "Erode",       "B.E (ECE)",        "Test Engineer"],
];

function makeProfile(spec, gender, index) {
  const [name, age, caste, motherTongue, maritalStatus, nativity, education, job] = spec;
  const id = `mock-${gender === "Male" ? "m" : "f"}-${index + 1}`;
  const regId = `${gender === "Male" ? "M" : "F"}${String(index + 1).padStart(4, "0")}`;
  const photo = avatar(name, gender);
  const contactNumber = `98${gender === "Male" ? "4" : "7"}${String(1000000 + index * 37).slice(-7)}`;

  const raw = {
    _id: id,
    id,
    name,
    gender,
    dob: dobForAge(age),
    maritalStatus,
    height: gender === "Male" ? "5ft 8in" : "5ft 4in",
    motherTongue,
    complexion: "Fair",
    religion: "Hindu",
    caste,
    subCaste: "—",
    gothram: "—",
    star: "Rohini",
    rasi: "Rishabam",
    padham: "1",
    nativity,
    education,
    job,
    income: "₹6–10 LPA",
    familyType: "Nuclear",
    fatherName: "—",
    fatherOccupation: "Business",
    motherName: "—",
    motherOccupation: "Homemaker",
    siblings: "1",
    contactNumber,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
    address: `${nativity}, Tamil Nadu`,
    aboutMe: `${name} is a ${age}-year-old ${job} from ${nativity}. (Test profile)`,
    expectations: "Looking for a caring and understanding life partner.",
    photoPreviews: [photo],
    horoscopePreview: { rasi: null, amsam: null },
  };

  // Matches the flat shape produced by mapProfile() in api.js.
  return {
    id,
    regId,
    name,
    caste,
    gender,
    language: motherTongue,
    marital: maritalStatus,
    age,
    phone: contactNumber,
    photo,
    raw,
  };
}

export const mockProfiles = [
  ...MALE_SPECS.map((s, i) => makeProfile(s, "Male", i)),
  ...FEMALE_SPECS.map((s, i) => makeProfile(s, "Female", i)),
];

export default mockProfiles;
