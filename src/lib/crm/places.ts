/**
 * Indian states, union territories and the main cities (with industrial towns the trade ships to),
 * for reading a delivery place out of an email. Lookups ignore case.
 */

export const states = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  // Union territories
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

/** City → state. Alternative spellings point to the same state. */
const cityList: [string, string][] = [
  // Gujarat
  ["Ahmedabad", "Gujarat"],
  ["Surat", "Gujarat"],
  ["Vadodara", "Gujarat"],
  ["Baroda", "Gujarat"],
  ["Rajkot", "Gujarat"],
  ["Bhavnagar", "Gujarat"],
  ["Jamnagar", "Gujarat"],
  ["Gandhinagar", "Gujarat"],
  ["Ankleshwar", "Gujarat"],
  ["Bharuch", "Gujarat"],
  ["Vapi", "Gujarat"],
  ["Valsad", "Gujarat"],
  ["Navsari", "Gujarat"],
  ["Morbi", "Gujarat"],
  ["Mehsana", "Gujarat"],
  ["Dahej", "Gujarat"],
  ["Junagadh", "Gujarat"],
  // Maharashtra
  ["Mumbai", "Maharashtra"],
  ["Bombay", "Maharashtra"],
  ["Navi Mumbai", "Maharashtra"],
  ["Thane", "Maharashtra"],
  ["Bhiwandi", "Maharashtra"],
  ["Pune", "Maharashtra"],
  ["Nagpur", "Maharashtra"],
  ["Nashik", "Maharashtra"],
  ["Aurangabad", "Maharashtra"],
  ["Kolhapur", "Maharashtra"],
  ["Solapur", "Maharashtra"],
  ["Tarapur", "Maharashtra"],
  ["Boisar", "Maharashtra"],
  ["Palghar", "Maharashtra"],
  ["Vasai", "Maharashtra"],
  ["Taloja", "Maharashtra"],
  ["Amravati", "Maharashtra"],
  ["Jalgaon", "Maharashtra"],
  // Delhi NCR, Haryana, Punjab, Himachal
  ["New Delhi", "Delhi"],
  ["Delhi", "Delhi"],
  ["Gurugram", "Haryana"],
  ["Gurgaon", "Haryana"],
  ["Faridabad", "Haryana"],
  ["Sonipat", "Haryana"],
  ["Panipat", "Haryana"],
  ["Ambala", "Haryana"],
  ["Bahadurgarh", "Haryana"],
  ["Ludhiana", "Punjab"],
  ["Amritsar", "Punjab"],
  ["Jalandhar", "Punjab"],
  ["Mohali", "Punjab"],
  ["Chandigarh", "Chandigarh"],
  ["Baddi", "Himachal Pradesh"],
  ["Shimla", "Himachal Pradesh"],
  ["Solan", "Himachal Pradesh"],
  // Uttar Pradesh, Uttarakhand
  ["Noida", "Uttar Pradesh"],
  ["Greater Noida", "Uttar Pradesh"],
  ["Ghaziabad", "Uttar Pradesh"],
  ["Lucknow", "Uttar Pradesh"],
  ["Kanpur", "Uttar Pradesh"],
  ["Agra", "Uttar Pradesh"],
  ["Varanasi", "Uttar Pradesh"],
  ["Meerut", "Uttar Pradesh"],
  ["Aligarh", "Uttar Pradesh"],
  ["Prayagraj", "Uttar Pradesh"],
  ["Allahabad", "Uttar Pradesh"],
  ["Kannauj", "Uttar Pradesh"],
  ["Bareilly", "Uttar Pradesh"],
  ["Dehradun", "Uttarakhand"],
  ["Haridwar", "Uttarakhand"],
  ["Rudrapur", "Uttarakhand"],
  // Rajasthan, Madhya Pradesh, Chhattisgarh
  ["Jaipur", "Rajasthan"],
  ["Jodhpur", "Rajasthan"],
  ["Udaipur", "Rajasthan"],
  ["Kota", "Rajasthan"],
  ["Bhiwadi", "Rajasthan"],
  ["Ajmer", "Rajasthan"],
  ["Bikaner", "Rajasthan"],
  ["Indore", "Madhya Pradesh"],
  ["Bhopal", "Madhya Pradesh"],
  ["Jabalpur", "Madhya Pradesh"],
  ["Gwalior", "Madhya Pradesh"],
  ["Pithampur", "Madhya Pradesh"],
  ["Dewas", "Madhya Pradesh"],
  ["Ujjain", "Madhya Pradesh"],
  ["Raipur", "Chhattisgarh"],
  ["Bhilai", "Chhattisgarh"],
  // South
  ["Bengaluru", "Karnataka"],
  ["Bangalore", "Karnataka"],
  ["Mysuru", "Karnataka"],
  ["Mysore", "Karnataka"],
  ["Mangaluru", "Karnataka"],
  ["Mangalore", "Karnataka"],
  ["Hubballi", "Karnataka"],
  ["Hubli", "Karnataka"],
  ["Belagavi", "Karnataka"],
  ["Chennai", "Tamil Nadu"],
  ["Madras", "Tamil Nadu"],
  ["Coimbatore", "Tamil Nadu"],
  ["Madurai", "Tamil Nadu"],
  ["Tiruppur", "Tamil Nadu"],
  ["Salem", "Tamil Nadu"],
  ["Erode", "Tamil Nadu"],
  ["Tiruchirappalli", "Tamil Nadu"],
  ["Trichy", "Tamil Nadu"],
  ["Hosur", "Tamil Nadu"],
  ["Hyderabad", "Telangana"],
  ["Secunderabad", "Telangana"],
  ["Warangal", "Telangana"],
  ["Visakhapatnam", "Andhra Pradesh"],
  ["Vizag", "Andhra Pradesh"],
  ["Vijayawada", "Andhra Pradesh"],
  ["Guntur", "Andhra Pradesh"],
  ["Nellore", "Andhra Pradesh"],
  ["Tirupati", "Andhra Pradesh"],
  ["Kochi", "Kerala"],
  ["Cochin", "Kerala"],
  ["Thiruvananthapuram", "Kerala"],
  ["Trivandrum", "Kerala"],
  ["Kozhikode", "Kerala"],
  ["Calicut", "Kerala"],
  ["Thrissur", "Kerala"],
  ["Puducherry", "Puducherry"],
  ["Pondicherry", "Puducherry"],
  ["Panaji", "Goa"],
  ["Margao", "Goa"],
  // East and North-east
  ["Kolkata", "West Bengal"],
  ["Calcutta", "West Bengal"],
  ["Howrah", "West Bengal"],
  ["Siliguri", "West Bengal"],
  ["Durgapur", "West Bengal"],
  ["Bhubaneswar", "Odisha"],
  ["Cuttack", "Odisha"],
  ["Patna", "Bihar"],
  ["Ranchi", "Jharkhand"],
  ["Jamshedpur", "Jharkhand"],
  ["Dhanbad", "Jharkhand"],
  ["Guwahati", "Assam"],
  ["Shillong", "Meghalaya"],
  ["Imphal", "Manipur"],
  ["Agartala", "Tripura"],
  ["Gangtok", "Sikkim"],
  // Territories
  ["Silvassa", "Dadra and Nagar Haveli and Daman and Diu"],
  ["Daman", "Dadra and Nagar Haveli and Daman and Diu"],
  ["Srinagar", "Jammu and Kashmir"],
  ["Jammu", "Jammu and Kashmir"],
  ["Kathua", "Jammu and Kashmir"],
  ["Leh", "Ladakh"],
  ["Port Blair", "Andaman and Nicobar Islands"],
];

export const cities: ReadonlyMap<string, { city: string; state: string }> = new Map(
  cityList.map(([city, state]) => [city.toLowerCase(), { city, state }]),
);

const stateByName = new Map(states.map((s) => [s.toLowerCase(), s as string]));

/** The state with this name (any case), if it is one. */
export const findState = (name: string) => stateByName.get(name.trim().toLowerCase());

/** The city with this name (any case), if it is a known one. */
export const findCity = (name: string) => cities.get(name.trim().toLowerCase());

/** City names, longest first, so "Navi Mumbai" is found before "Mumbai". */
export const cityNames = [...cities.values()]
  .map((c) => c.city)
  .sort((a, b) => b.length - a.length);

/**
 * The first known city in the text, with its state, e.g. "Surat, Gujarat". Word boundaries are
 * respected and the earliest mention wins.
 */
export function findPlace(
  text: string,
): { city: string; state: string; match: string } | undefined {
  let best: { city: string; state: string; match: string; index: number } | undefined;
  for (const name of cityNames) {
    const re = new RegExp(`(?<![A-Za-z])${name.replace(/ /g, "\\s+")}(?![A-Za-z])`, "i");
    const m = re.exec(text);
    if (m && (!best || m.index < best.index)) {
      const place = cities.get(name.toLowerCase())!;
      best = { ...place, match: m[0], index: m.index };
    }
  }
  return best && { city: best.city, state: best.state, match: best.match };
}
