export interface Station {
  code: string;
  name: string;
  city: string;
}

/** Major Indian stations — used for autocomplete. The backend search
 *  accepts any valid station code; this list only drives the UI. */
export const STATIONS: Station[] = [
  { code: "NDLS", name: "New Delhi", city: "Delhi" },
  { code: "DLI", name: "Old Delhi", city: "Delhi" },
  { code: "NZM", name: "Hazrat Nizamuddin", city: "Delhi" },
  { code: "ANVT", name: "Anand Vihar Terminal", city: "Delhi" },
  { code: "BPL", name: "Bhopal Jn", city: "Bhopal" },
  { code: "HBJ", name: "Habibganj (Rani Kamalapati)", city: "Bhopal" },
  { code: "MAS", name: "Chennai Central", city: "Chennai" },
  { code: "MS", name: "Chennai Egmore", city: "Chennai" },
  { code: "CSTM", name: "Mumbai CSMT", city: "Mumbai" },
  { code: "BCT", name: "Mumbai Central", city: "Mumbai" },
  { code: "LTT", name: "Lokmanya Tilak Terminus", city: "Mumbai" },
  { code: "BANDRA", name: "Bandra Terminus", city: "Mumbai" },
  { code: "HWH", name: "Howrah Jn", city: "Kolkata" },
  { code: "SDAH", name: "Sealdah", city: "Kolkata" },
  { code: "KOAA", name: "Kolkata", city: "Kolkata" },
  { code: "BNC", name: "Bengaluru Cantt", city: "Bengaluru" },
  { code: "SBC", name: "KSR Bengaluru City", city: "Bengaluru" },
  { code: "YPR", name: "Yesvantpur Jn", city: "Bengaluru" },
  { code: "HYB", name: "Hyderabad Deccan", city: "Hyderabad" },
  { code: "SC", name: "Secunderabad Jn", city: "Hyderabad" },
  { code: "KCG", name: "Kacheguda", city: "Hyderabad" },
  { code: "PUNE", name: "Pune Jn", city: "Pune" },
  { code: "ADI", name: "Ahmedabad Jn", city: "Ahmedabad" },
  { code: "JP", name: "Jaipur Jn", city: "Jaipur" },
  { code: "JU", name: "Jodhpur Jn", city: "Jodhpur" },
  { code: "UDZ", name: "Udaipur City", city: "Udaipur" },
  { code: "LKO", name: "Lucknow Charbagh", city: "Lucknow" },
  { code: "CNB", name: "Kanpur Central", city: "Kanpur" },
  { code: "PRYJ", name: "Prayagraj Jn", city: "Prayagraj" },
  { code: "BSB", name: "Varanasi Jn", city: "Varanasi" },
  { code: "GKP", name: "Gorakhpur Jn", city: "Gorakhpur" },
  { code: "PNBE", name: "Patna Jn", city: "Patna" },
  { code: "RNC", name: "Ranchi Jn", city: "Ranchi" },
  { code: "BBS", name: "Bhubaneswar", city: "Bhubaneswar" },
  { code: "VSKP", name: "Visakhapatnam Jn", city: "Visakhapatnam" },
  { code: "Vijayawada", name: "Vijayawada Jn", city: "Vijayawada" },
  { code: "TPTY", name: "Tirupati", city: "Tirupati" },
  { code: "ERS", name: "Ernakulam Jn", city: "Kochi" },
  { code: "TVC", name: "Thiruvananthapuram Central", city: "Thiruvananthapuram" },
  { code: "MAQ", name: "Mangaluru Central", city: "Mangaluru" },
  { code: "MAO", name: "Madgaon Jn", city: "Goa" },
  { code: "GWL", name: "Gwalior Jn", city: "Gwalior" },
  { code: "JHS", name: "Jhansi Jn", city: "Jhansi" },
  { code: "AGC", name: "Agra Cantt", city: "Agra" },
  { code: "MTJ", name: "Mathura Jn", city: "Mathura" },
  { code: "CDG", name: "Chandigarh", city: "Chandigarh" },
  { code: "ASR", name: "Amritsar Jn", city: "Amritsar" },
  { code: "LUD", name: "Ludhiana Jn", city: "Ludhiana" },
  { code: "JAT", name: "Jammu Tawi", city: "Jammu" },
  { code: "SVDK", name: "Shri Mata Vaishno Devi Katra", city: "Katra" },
  { code: "DNR", name: "Danapur", city: "Patna" },
  { code: "NAG", name: "Nagpur Jn", city: "Nagpur" },
  { code: "NGP", name: "Nagpur", city: "Nagpur" },
  { code: "SUR", name: "Solapur", city: "Solapur" },
  { code: "KOL", name: "Kolhapur", city: "Kolhapur" },
  { code: "INDB", name: "Indore Jn", city: "Indore" },
  { code: "UJN", name: "Ujjain Jn", city: "Ujjain" },
  { code: "RTM", name: "Ratlam Jn", city: "Ratlam" },
  { code: "KOTA", name: "Kota Jn", city: "Kota" },
  { code: "AJMER", name: "Ajmer Jn", city: "Ajmer" },
  { code: "BKN", name: "Bikaner Jn", city: "Bikaner" },
  { code: "DEE", name: "Delhi Sarai Rohilla", city: "Delhi" },
  { code: "GZB", name: "Ghaziabad Jn", city: "Ghaziabad" },
  { code: "MB", name: "Moradabad Jn", city: "Moradabad" },
  { code: "BE", name: "Bareilly Jn", city: "Bareilly" },
  { code: "DDN", name: "Dehradun", city: "Dehradun" },
  { code: "HW", name: "Haridwar Jn", city: "Haridwar" },
  { code: "RISHIKESH", name: "Rishikesh", city: "Rishikesh" },
  { code: "SCL", name: "Silchar", city: "Silchar" },
  { code: "GHY", name: "Guwahati", city: "Guwahati" },
  { code: "NJP", name: "New Jalpaiguri", city: "Siliguri" },
  { code: "MLDT", name: "Malda Town", city: "Malda" },
  { code: "BGP", name: "Bhagalpur Jn", city: "Bhagalpur" },
  { code: "MFP", name: "Muzaffarpur Jn", city: "Muzaffarpur" },
  { code: "DGR", name: "Durgapur", city: "Durgapur" },
  { code: "ASN", name: "Asansol Jn", city: "Asansol" },
  { code: "DHN", name: "Dhanbad Jn", city: "Dhanbad" },
  { code: "BOKARO", name: "Bokaro Steel City", city: "Bokaro" },
  { code: "TATA", name: "Tatanagar Jn", city: "Jamshedpur" },
  { code: "ROU", name: "Rourkela Jn", city: "Rourkela" },
  { code: "SBP", name: "Sambalpur Jn", city: "Sambalpur" },
  { code: "PURI", name: "Puri", city: "Puri" },
  { code: "CTC", name: "Cuttack Jn", city: "Cuttack" },
];

export function searchStations(query: string, limit = 8): Station[] {
  const q = query.trim().toLowerCase();
  if (!q) return STATIONS.slice(0, limit);
  return STATIONS.filter(
    (s) =>
      s.code.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.city.toLowerCase().includes(q),
  ).slice(0, limit);
}

export function findStation(code: string): Station | undefined {
  return STATIONS.find((s) => s.code.toUpperCase() === code.toUpperCase());
}
