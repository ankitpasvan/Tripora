// Indian airports served by Tripora flight search (demo catalogue).
// Codes are IATA codes; names are city + airport for the search widget.

export interface Airport {
  code: string;
  city: string;
  name: string;
}

export const AIRPORTS: Airport[] = [
  { code: "DEL", city: "New Delhi", name: "Indira Gandhi International" },
  { code: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji Maharaj Intl" },
  { code: "BLR", city: "Bengaluru", name: "Kempegowda International" },
  { code: "MAA", city: "Chennai", name: "Chennai International" },
  { code: "HYD", city: "Hyderabad", name: "Rajiv Gandhi International" },
  { code: "CCU", city: "Kolkata", name: "Netaji Subhas Chandra Bose Intl" },
  { code: "AMD", city: "Ahmedabad", name: "Sardar Vallabhbhai Patel Intl" },
  { code: "PNQ", city: "Pune", name: "Pune International" },
  { code: "GOI", city: "Goa", name: "Manohar International (Mopa)" },
  { code: "JAI", city: "Jaipur", name: "Jaipur International" },
  { code: "LKO", city: "Lucknow", name: "Chaudhary Charan Singh Intl" },
  { code: "COK", city: "Kochi", name: "Cochin International" },
  { code: "GAU", city: "Guwahati", name: "Lokpriya Gopinath Bordoloi Intl" },
  { code: "BBI", city: "Bhubaneswar", name: "Biju Patnaik International" },
  { code: "PAT", city: "Patna", name: "Jay Prakash Narayan Intl" },
  { code: "IXC", city: "Chandigarh", name: "Shaheed Bhagat Singh Intl" },
  { code: "NAG", city: "Nagpur", name: "Dr. Babasaheb Ambedkar Intl" },
  { code: "IDR", city: "Indore", name: "Devi Ahilya Bai Holkar" },
  { code: "VNS", city: "Varanasi", name: "Lal Bahadur Shastri Intl" },
  { code: "SXR", city: "Srinagar", name: "Sheikh ul-Alam Intl" },
  { code: "ATQ", city: "Amritsar", name: "Sri Guru Ram Dass Jee Intl" },
  { code: "TRV", city: "Thiruvananthapuram", name: "Trivandrum Intl" },
  { code: "VTZ", city: "Visakhapatnam", name: "Visakhapatnam Intl" },
  { code: "RPR", city: "Raipur", name: "Swami Vivekananda Airport" },
];

export function airportLabel(code: string): string {
  const a = AIRPORTS.find((x) => x.code === code);
  return a ? `${a.city} (${a.code})` : code;
}
