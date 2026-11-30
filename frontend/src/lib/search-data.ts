export interface Station {
  code: string;
  name: string;
  city: string;
}

export interface Airport {
  code: string;
  name: string;
  city: string;
}

/** Major Indian railway stations — factual station codes. */
export const STATIONS: Station[] = [
  { code: "NDLS", name: "New Delhi", city: "New Delhi" },
  { code: "DLI", name: "Old Delhi", city: "New Delhi" },
  { code: "NZM", name: "Hazrat Nizamuddin", city: "New Delhi" },
  { code: "ANVT", name: "Anand Vihar Terminal", city: "New Delhi" },
  { code: "BPL", name: "Bhopal Junction", city: "Bhopal" },
  { code: "JBP", name: "Jabalpur", city: "Jabalpur" },
  { code: "INDB", name: "Indore Junction", city: "Indore" },
  { code: "GWL", name: "Gwalior Junction", city: "Gwalior" },
  { code: "BCT", name: "Mumbai Central", city: "Mumbai" },
  { code: "CSMT", name: "Chhatrapati Shivaji Maharaj Terminus", city: "Mumbai" },
  { code: "LTT", name: "Lokmanya Tilak Terminus", city: "Mumbai" },
  { code: "PUNE", name: "Pune Junction", city: "Pune" },
  { code: "NGP", name: "Nagpur Junction", city: "Nagpur" },
  { code: "MAS", name: "MGR Chennai Central", city: "Chennai" },
  { code: "MS", name: "Chennai Egmore", city: "Chennai" },
  { code: "SBC", name: "KSR Bengaluru", city: "Bengaluru" },
  { code: "YPR", name: "Yesvantpur Junction", city: "Bengaluru" },
  { code: "HWH", name: "Howrah Junction", city: "Kolkata" },
  { code: "SDAH", name: "Sealdah", city: "Kolkata" },
  { code: "KOAA", name: "Kolkata", city: "Kolkata" },
  { code: "BBS", name: "Bhubaneswar", city: "Bhubaneswar" },
  { code: "VSKP", name: "Visakhapatnam Junction", city: "Visakhapatnam" },
  { code: "SC", name: "Secunderabad Junction", city: "Hyderabad" },
  { code: "HYB", name: "Hyderabad Deccan", city: "Hyderabad" },
  { code: "BZA", name: "Vijayawada Junction", city: "Vijayawada" },
  { code: "TVC", name: "Thiruvananthapuram Central", city: "Thiruvananthapuram" },
  { code: "ERS", name: "Ernakulam Junction", city: "Kochi" },
  { code: "MAQ", name: "Mangaluru Central", city: "Mangaluru" },
  { code: "ADI", name: "Ahmedabad Junction", city: "Ahmedabad" },
  { code: "BRC", name: "Vadodara Junction", city: "Vadodara" },
  { code: "ST", name: "Surat", city: "Surat" },
  { code: "JP", name: "Jaipur Junction", city: "Jaipur" },
  { code: "JU", name: "Jodhpur Junction", city: "Jodhpur" },
  { code: "UDZ", name: "Udaipur City", city: "Udaipur" },
  { code: "AII", name: "Ajmer Junction", city: "Ajmer" },
  { code: "LKO", name: "Lucknow Charbagh", city: "Lucknow" },
  { code: "CNB", name: "Kanpur Central", city: "Kanpur" },
  { code: "PRYJ", name: "Prayagraj Junction", city: "Prayagraj" },
  { code: "BSB", name: "Varanasi Junction", city: "Varanasi" },
  { code: "GKP", name: "Gorakhpur Junction", city: "Gorakhpur" },
  { code: "PNBE", name: "Patna Junction", city: "Patna" },
  { code: "RNC", name: "Ranchi Junction", city: "Ranchi" },
  { code: "GHY", name: "Guwahati", city: "Guwahati" },
  { code: "ASR", name: "Amritsar Junction", city: "Amritsar" },
  { code: "LDH", name: "Ludhiana Junction", city: "Ludhiana" },
  { code: "JAT", name: "Jammu Tawi", city: "Jammu" },
  { code: "CDG", name: "Chandigarh", city: "Chandigarh" },
  { code: "DNR", name: "Danapur", city: "Patna" },
  { code: "KGP", name: "Kharagpur Junction", city: "Kharagpur" },
  { code: "TATA", name: "Tatanagar Junction", city: "Jamshedpur" },
];

/** Major Indian airports — factual IATA codes. */
export const AIRPORTS: Airport[] = [
  { code: "DEL", name: "Indira Gandhi International", city: "New Delhi" },
  { code: "BOM", name: "Chhatrapati Shivaji Maharaj International", city: "Mumbai" },
  { code: "BLR", name: "Kempegowda International", city: "Bengaluru" },
  { code: "MAA", name: "Chennai International", city: "Chennai" },
  { code: "HYD", name: "Rajiv Gandhi International", city: "Hyderabad" },
  { code: "CCU", name: "Netaji Subhas Chandra Bose International", city: "Kolkata" },
  { code: "AMD", name: "Sardar Vallabhbhai Patel International", city: "Ahmedabad" },
  { code: "PNQ", name: "Pune International", city: "Pune" },
  { code: "GOI", name: "Manohar International", city: "Goa" },
  { code: "COK", name: "Cochin International", city: "Kochi" },
  { code: "JAI", name: "Jaipur International", city: "Jaipur" },
  { code: "LKO", name: "Chaudhary Charan Singh International", city: "Lucknow" },
  { code: "BBI", name: "Biju Patnaik International", city: "Bhubaneswar" },
  { code: "GAU", name: "Lokpriya Gopinath Bordoloi International", city: "Guwahati" },
  { code: "NAG", name: "Dr. Babasaheb Ambedkar International", city: "Nagpur" },
  { code: "IDR", name: "Devi Ahilya Bai Holkar Airport", city: "Indore" },
  { code: "TRV", name: "Thiruvananthapuram International", city: "Thiruvananthapuram" },
  { code: "VTZ", name: "Visakhapatnam International", city: "Visakhapatnam" },
  { code: "IXC", name: "Chandigarh International", city: "Chandigarh" },
  { code: "PAT", name: "Jay Prakash Narayan International", city: "Patna" },
];

export const TRAIN_CLASSES = [
  { value: "1A", label: "First AC (1A)" },
  { value: "2A", label: "Second AC (2A)" },
  { value: "3A", label: "Third AC (3A)" },
  { value: "CC", label: "AC Chair Car (CC)" },
  { value: "EC", label: "Executive Chair Car (EC)" },
  { value: "SL", label: "Sleeper (SL)" },
  { value: "2S", label: "Second Sitting (2S)" },
];

export const CABIN_CLASSES = [
  { value: "ECONOMY", label: "Economy" },
  { value: "PREMIUM_ECONOMY", label: "Premium Economy" },
  { value: "BUSINESS", label: "Business" },
];
