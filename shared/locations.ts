/** Curated Indian states/UTs for quick browsing. Free-text search covers all locations worldwide. */

export interface BrowseCity {
  name: string;
  latitude: number;
  longitude: number;
}

export interface IndianState {
  name: string;
  cities: BrowseCity[];
}

export const INDIAN_STATES: IndianState[] = [
  {
    name: 'Andhra Pradesh',
    cities: [
      { name: 'Visakhapatnam', latitude: 17.6868, longitude: 83.2185 },
      { name: 'Vijayawada', latitude: 16.1711, longitude: 80.6271 },
      { name: 'Guntur', latitude: 16.3067, longitude: 80.4365 },
      { name: 'Tirupati', latitude: 13.6288, longitude: 79.4192 },
    ],
  },
  {
    name: 'Arunachal Pradesh',
    cities: [
      { name: 'Itanagar', latitude: 27.0844, longitude: 93.365 },
      { name: 'Tawang', latitude: 27.5878, longitude: 91.8659 },
      { name: 'Bomdila', latitude: 27.2584, longitude: 92.3967 },
    ],
  },
  {
    name: 'Assam',
    cities: [
      { name: 'Guwahati', latitude: 26.1445, longitude: 91.7362 },
      { name: 'Dibrugarh', latitude: 27.4728, longitude: 94.912 },
      { name: 'Silchar', latitude: 24.7833, longitude: 92.8056 },
      { name: 'Jorhat', latitude: 26.7509, longitude: 94.2037 },
    ],
  },
  {
    name: 'Bihar',
    cities: [
      { name: 'Patna', latitude: 25.5941, longitude: 85.1376 },
      { name: 'Gaya', latitude: 24.7955, longitude: 84.9994 },
      { name: 'Bhagalpur', latitude: 25.2524, longitude: 86.9747 },
      { name: 'Muzaffarpur', latitude: 26.1205, longitude: 85.3647 },
    ],
  },
  {
    name: 'Chhattisgarh',
    cities: [
      { name: 'Raipur', latitude: 21.2514, longitude: 81.6296 },
      { name: 'Bhilai', latitude: 21.1904, longitude: 81.3392 },
      { name: 'Bilaspur', latitude: 22.0797, longitude: 82.1409 },
      { name: 'Korba', latitude: 22.3598, longitude: 82.1487 },
    ],
  },
  {
    name: 'Goa',
    cities: [
      { name: 'Panaji', latitude: 15.4909, longitude: 73.8278 },
      { name: 'Margao', latitude: 15.2729, longitude: 73.9594 },
      { name: 'Vasco da Gama', latitude: 15.3965, longitude: 73.8159 },
    ],
  },
  {
    name: 'Gujarat',
    cities: [
      { name: 'Ahmedabad', latitude: 23.0225, longitude: 72.5714 },
      { name: 'Surat', latitude: 21.1702, longitude: 72.8311 },
      { name: 'Vadodara', latitude: 22.3072, longitude: 73.1812 },
      { name: 'Rajkot', latitude: 22.3039, longitude: 70.8022 },
      { name: 'Gandhinagar', latitude: 23.2156, longitude: 72.6369 },
    ],
  },
  {
    name: 'Haryana',
    cities: [
      { name: 'Gurugram', latitude: 28.4595, longitude: 77.0266 },
      { name: 'Faridabad', latitude: 28.4089, longitude: 77.3178 },
      { name: 'Hisar', latitude: 29.1492, longitude: 75.7217 },
      { name: 'Karnal', latitude: 29.5694, longitude: 76.9824 },
      { name: 'Rohtak', latitude: 28.8028, longitude: 76.6346 },
    ],
  },
  {
    name: 'Himachal Pradesh',
    cities: [
      { name: 'Shimla', latitude: 31.1048, longitude: 77.1734 },
      { name: 'Manali', latitude: 32.2396, longitude: 77.1887 },
      { name: 'Dharamshala', latitude: 32.219, longitude: 76.3234 },
      { name: 'Solan', latitude: 30.8958, longitude: 77.1029 },
    ],
  },
  {
    name: 'Jharkhand',
    cities: [
      { name: 'Ranchi', latitude: 23.3441, longitude: 85.3096 },
      { name: 'Jamshedpur', latitude: 22.8046, longitude: 86.2029 },
      { name: 'Dhanbad', latitude: 23.8162, longitude: 86.4314 },
      { name: 'Bokaro', latitude: 23.6684, longitude: 86.1353 },
    ],
  },
  {
    name: 'Karnataka',
    cities: [
      { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
      { name: 'Mysuru', latitude: 12.2958, longitude: 76.6394 },
      { name: 'Hubballi', latitude: 15.3645, longitude: 75.124 },
      { name: 'Mangaluru', latitude: 12.9141, longitude: 74.856 },
      { name: 'Belagavi', latitude: 15.8497, longitude: 74.4977 },
    ],
  },
  {
    name: 'Kerala',
    cities: [
      { name: 'Thiruvananthapuram', latitude: 8.5241, longitude: 76.9366 },
      { name: 'Kochi', latitude: 9.9312, longitude: 76.2673 },
      { name: 'Kozhikode', latitude: 11.2588, longitude: 75.7804 },
      { name: 'Thrissur', latitude: 10.5276, longitude: 76.2144 },
    ],
  },
  {
    name: 'Madhya Pradesh',
    cities: [
      { name: 'Bhopal', latitude: 23.2599, longitude: 77.4126 },
      { name: 'Indore', latitude: 22.7196, longitude: 75.8577 },
      { name: 'Jabalpur', latitude: 23.1815, longitude: 79.9864 },
      { name: 'Gwalior', latitude: 26.2183, longitude: 78.1828 },
      { name: 'Ujjain', latitude: 23.1765, longitude: 75.7885 },
    ],
  },
  {
    name: 'Maharashtra',
    cities: [
      { name: 'Mumbai', latitude: 19.076, longitude: 72.8777 },
      { name: 'Pune', latitude: 18.5204, longitude: 73.8567 },
      { name: 'Nagpur', latitude: 21.1463, longitude: 79.0882 },
      { name: 'Nashik', latitude: 19.9975, longitude: 73.7898 },
      { name: 'Thane', latitude: 19.2183, longitude: 72.9781 },
    ],
  },
  {
    name: 'Manipur',
    cities: [
      { name: 'Imphal', latitude: 24.6637, longitude: 93.9063 },
      { name: 'Thoubal', latitude: 24.6384, longitude: 93.9735 },
      { name: 'Bishnupur', latitude: 24.63, longitude: 93.76 },
    ],
  },
  {
    name: 'Meghalaya',
    cities: [
      { name: 'Shillong', latitude: 25.5788, longitude: 91.8933 },
      { name: 'Tura', latitude: 25.5082, longitude: 90.2174 },
      { name: 'Nongpoh', latitude: 25.91, longitude: 91.88 },
    ],
  },
  {
    name: 'Mizoram',
    cities: [
      { name: 'Aizawl', latitude: 23.7275, longitude: 92.7176 },
      { name: 'Lunglei', latitude: 22.5285, longitude: 92.7364 },
      { name: 'Champhai', latitude: 23.216, longitude: 93.34 },
    ],
  },
  {
    name: 'Nagaland',
    cities: [
      { name: 'Kohima', latitude: 25.6756, longitude: 94.1086 },
      { name: 'Dimapur', latitude: 25.9021, longitude: 93.726 },
      { name: 'Mokokchung', latitude: 26.325, longitude: 94.502 },
    ],
  },
  {
    name: 'Odisha',
    cities: [
      { name: 'Bhubaneswar', latitude: 20.9517, longitude: 85.0985 },
      { name: 'Cuttack', latitude: 20.4625, longitude: 85.8828 },
      { name: 'Rourkela', latitude: 22.2224, longitude: 84.8559 },
      { name: 'Puri', latitude: 19.8135, longitude: 85.8312 },
    ],
  },
  {
    name: 'Punjab',
    cities: [
      { name: 'Amritsar', latitude: 31.634, longitude: 74.8723 },
      { name: 'Ludhiana', latitude: 30.901, longitude: 75.8573 },
      { name: 'Patiala', latitude: 30.3398, longitude: 76.3869 },
      { name: 'Jalandhar', latitude: 31.326, longitude: 75.5762 },
    ],
  },
  {
    name: 'Rajasthan',
    cities: [
      { name: 'Jaipur', latitude: 26.9124, longitude: 75.7873 },
      { name: 'Jodhpur', latitude: 26.2389, longitude: 73.0243 },
      { name: 'Udaipur', latitude: 24.5854, longitude: 73.7125 },
      { name: 'Kota', latitude: 25.2138, longitude: 75.8648 },
      { name: 'Ajmer', latitude: 26.4499, longitude: 74.6399 },
    ],
  },
  {
    name: 'Sikkim',
    cities: [
      { name: 'Gangtok', latitude: 27.3389, longitude: 88.6065 },
      { name: 'Mangan', latitude: 27.5167, longitude: 88.56 },
      { name: 'Namchi', latitude: 27.17, longitude: 88.27 },
    ],
  },
  {
    name: 'Tamil Nadu',
    cities: [
      { name: 'Chennai', latitude: 13.0827, longitude: 80.2707 },
      { name: 'Coimbatore', latitude: 11.0168, longitude: 76.9558 },
      { name: 'Madurai', latitude: 9.9252, longitude: 78.1198 },
      { name: 'Tiruchirappalli', latitude: 10.7905, longitude: 78.7047 },
      { name: 'Salem', latitude: 11.6643, longitude: 78.146 },
    ],
  },
  {
    name: 'Telangana',
    cities: [
      { name: 'Hyderabad', latitude: 17.385, longitude: 78.4867 },
      { name: 'Warangal', latitude: 17.9784, longitude: 79.5941 },
      { name: 'Nizamabad', latitude: 18.6725, longitude: 78.0941 },
      { name: 'Khammam', latitude: 17.2512, longitude: 80.1546 },
    ],
  },
  {
    name: 'Tripura',
    cities: [
      { name: 'Agartala', latitude: 23.9408, longitude: 91.9882 },
      { name: 'Udaipur', latitude: 23.53, longitude: 91.29 },
      { name: 'Dharmanagar', latitude: 24.38, longitude: 92.15 },
    ],
  },
  {
    name: 'Uttar Pradesh',
    cities: [
      { name: 'Lucknow', latitude: 26.8467, longitude: 80.9462 },
      { name: 'Kanpur', latitude: 26.4499, longitude: 80.3319 },
      { name: 'Varanasi', latitude: 25.3176, longitude: 82.9739 },
      { name: 'Agra', latitude: 27.1618, longitude: 78.0125 },
      { name: 'Noida', latitude: 28.5355, longitude: 77.391 },
      { name: 'Ghaziabad', latitude: 28.6692, longitude: 77.4538 },
      { name: 'Prayagraj', latitude: 25.4358, longitude: 81.8463 },
    ],
  },
  {
    name: 'Uttarakhand',
    cities: [
      { name: 'Dehradun', latitude: 30.3165, longitude: 78.0322 },
      { name: 'Haridwar', latitude: 29.9457, longitude: 78.1642 },
      { name: 'Rishikesh', latitude: 30.0869, longitude: 78.2676 },
      { name: 'Haldwani', latitude: 29.2189, longitude: 79.5134 },
      { name: 'Nainital', latitude: 29.3919, longitude: 79.4542 },
    ],
  },
  {
    name: 'West Bengal',
    cities: [
      { name: 'Kolkata', latitude: 22.5726, longitude: 88.3639 },
      { name: 'Howrah', latitude: 22.5958, longitude: 88.2636 },
      { name: 'Siliguri', latitude: 26.7271, longitude: 88.3953 },
      { name: 'Darjeeling', latitude: 27.036, longitude: 88.2627 },
      { name: 'Asansol', latitude: 23.6739, longitude: 86.9524 },
    ],
  },
  {
    name: 'Andaman & Nicobar Islands',
    cities: [{ name: 'Port Blair', latitude: 11.7401, longitude: 92.6586 }],
  },
  {
    name: 'Chandigarh',
    cities: [{ name: 'Chandigarh', latitude: 30.7333, longitude: 76.7794 }],
  },
  {
    name: 'Dadra & Nagar Haveli and Daman & Diu',
    cities: [
      { name: 'Daman', latitude: 20.3974, longitude: 72.8328 },
      { name: 'Diu', latitude: 20.714, longitude: 70.9849 },
      { name: 'Silvassa', latitude: 20.2736, longitude: 73.0172 },
    ],
  },
  {
    name: 'Delhi',
    cities: [
      { name: 'New Delhi', latitude: 28.6139, longitude: 77.209 },
      { name: 'Delhi', latitude: 28.7041, longitude: 77.1025 },
      { name: 'Dwarka', latitude: 28.5921, longitude: 77.046 },
    ],
  },
  {
    name: 'Jammu & Kashmir',
    cities: [
      { name: 'Srinagar', latitude: 34.0837, longitude: 74.7973 },
      { name: 'Jammu', latitude: 32.7266, longitude: 74.857 },
      { name: 'Baramulla', latitude: 34.2049, longitude: 74.3425 },
      { name: 'Anantnag', latitude: 33.7319, longitude: 75.1495 },
    ],
  },
  {
    name: 'Ladakh',
    cities: [
      { name: 'Leh', latitude: 34.1526, longitude: 77.5771 },
      { name: 'Kargil', latitude: 34.2978, longitude: 76.849 },
    ],
  },
  {
    name: 'Lakshadweep',
    cities: [{ name: 'Kavaratti', latitude: 10.565, longitude: 72.635 }],
  },
  {
    name: 'Puducherry',
    cities: [
      { name: 'Puducherry', latitude: 11.9416, longitude: 79.8083 },
      { name: 'Karaikal', latitude: 10.9243, longitude: 79.8376 },
      { name: 'Yanam', latitude: 16.4348, longitude: 82.2234 },
      { name: 'Mahé', latitude: 11.7039, longitude: 75.9351 },
    ],
  },
];

export const DEFAULT_BROWSE_STATE: IndianState =
  INDIAN_STATES.find((state) => state.name === 'Delhi') ?? INDIAN_STATES[0]!;
