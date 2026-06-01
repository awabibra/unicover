INSERT INTO universities (
  slug, name, city, country, lat, lng, image_url, acceptance_rate, annual_tuition_eur, ecosystem, rigor, trajectory_founder, trajectory_sovereign, trajectory_institutional, trajectory_deep_tech, core_disciplines
) VALUES
-- EUROPE
('eth-zurich', 'ETH Zurich', 'Zurich', 'Switzerland', 47.3763, 8.5477, 'https://picsum.photos/seed/eth-zurich/1200/800', 27.00, 1500, 'global_hub', 'ruthless', 8, 4, 7, 10, '{"Engineering", "Computer Science", "Physics", "Mathematics"}'),
('tu-munich', 'TU Munich', 'Munich', 'Germany', 48.1499, 11.5683, 'https://picsum.photos/seed/tu-munich/1200/800', 8.00, 4000, 'global_hub', 'efficient', 7, 3, 8, 9, '{"Engineering", "Computer Science", "Business"}'),
('lmu-munich', 'LMU Munich', 'Munich', 'Germany', 48.1508, 11.5802, 'https://picsum.photos/seed/lmu-munich/1200/800', 16.00, 0, 'traditional_crucible', 'collaborative', 4, 7, 7, 6, '{"Humanities", "Medicine", "Natural Sciences"}'),
('tu-wien', 'TU Wien', 'Vienna', 'Austria', 48.1990, 16.3699, 'https://picsum.photos/seed/tu-wien/1200/800', 30.00, 1500, 'emerging_frontier', 'efficient', 6, 4, 6, 8, '{"Engineering", "Computer Science", "Architecture"}'),
('ku-leuven', 'KU Leuven', 'Leuven', 'Belgium', 50.8798, 4.7005, 'https://picsum.photos/seed/ku-leuven/1200/800', 45.00, 3900, 'traditional_crucible', 'ruthless', 5, 6, 6, 7, '{"Medicine", "Law", "Engineering", "Humanities"}'),
('university-of-amsterdam', 'University of Amsterdam', 'Amsterdam', 'Netherlands', 52.3676, 4.9041, 'https://picsum.photos/seed/university-of-amsterdam/1200/800', 4.00, 12000, 'global_hub', 'collaborative', 6, 6, 7, 5, '{"Social Sciences", "Humanities", "Economics", "Law"}'),
('bocconi-university', 'Bocconi University', 'Milan', 'Italy', 45.4494, 9.1896, 'https://picsum.photos/seed/bocconi-university/1200/800', 38.00, 15000, 'global_hub', 'efficient', 7, 5, 10, 2, '{"Economics", "Management", "Finance", "Law"}'),
('sciences-po-paris', 'Sciences Po Paris', 'Paris', 'France', 48.8541, 2.3284, 'https://picsum.photos/seed/sciences-po-paris/1200/800', 10.00, 14000, 'global_hub', 'ruthless', 5, 10, 8, 1, '{"Political Science", "International Relations", "Law", "History"}'),
('sorbonne-university', 'Sorbonne University', 'Paris', 'France', 48.8491, 2.3430, 'https://picsum.photos/seed/sorbonne-university/1200/800', 18.00, 3770, 'traditional_crucible', 'collaborative', 4, 6, 6, 7, '{"Humanities", "Science", "Medicine", "Literature"}'),
('epfl', 'EPFL', 'Lausanne', 'Switzerland', 46.5191, 6.5668, 'https://picsum.photos/seed/epfl/1200/800', 20.00, 1500, 'global_hub', 'ruthless', 9, 3, 6, 10, '{"Engineering", "Computer Science", "Life Sciences", "Physics"}'),

-- UK
('university-of-oxford', 'University of Oxford', 'Oxford', 'UK', 51.7548, -1.2544, 'https://picsum.photos/seed/university-of-oxford/1200/800', 17.50, 35000, 'traditional_crucible', 'ruthless', 7, 10, 9, 8, '{"Humanities", "Sciences", "Medicine", "Social Sciences"}'),
('university-of-cambridge', 'University of Cambridge', 'Cambridge', 'UK', 52.2053, 0.1192, 'https://picsum.photos/seed/university-of-cambridge/1200/800', 21.00, 35000, 'traditional_crucible', 'ruthless', 8, 9, 9, 9, '{"Mathematics", "Sciences", "Engineering", "Humanities"}'),
('imperial-college-london', 'Imperial College London', 'London', 'UK', 51.4988, -0.1749, 'https://picsum.photos/seed/imperial-college-london/1200/800', 14.30, 40000, 'global_hub', 'ruthless', 8, 4, 8, 10, '{"Engineering", "Medicine", "Business", "Sciences"}'),
('ucl', 'UCL', 'London', 'UK', 51.5246, -0.1340, 'https://picsum.photos/seed/ucl/1200/800', 12.00, 32000, 'global_hub', 'collaborative', 7, 7, 8, 8, '{"Medicine", "Architecture", "Social Sciences", "Engineering"}'),
('university-of-edinburgh', 'University of Edinburgh', 'Edinburgh', 'UK', 55.9445, -3.1892, 'https://picsum.photos/seed/university-of-edinburgh/1200/800', 10.00, 28000, 'traditional_crucible', 'collaborative', 6, 6, 7, 7, '{"Informatics", "Humanities", "Medicine", "Law"}'),
('lse', 'LSE', 'London', 'UK', 51.5144, -0.1165, 'https://picsum.photos/seed/lse/1200/800', 8.90, 28000, 'global_hub', 'efficient', 7, 9, 10, 2, '{"Economics", "Politics", "Law", "Social Sciences"}'),

-- US
('mit', 'MIT', 'Cambridge', 'USA', 42.3601, -71.0942, 'https://picsum.photos/seed/mit/1200/800', 4.00, 58000, 'global_hub', 'ruthless', 10, 5, 8, 10, '{"Engineering", "Computer Science", "Physics", "Economics"}'),
('stanford-university', 'Stanford University', 'Stanford', 'USA', 37.4275, -122.1697, 'https://picsum.photos/seed/stanford-university/1200/800', 3.90, 60000, 'global_hub', 'collaborative', 10, 6, 9, 10, '{"Computer Science", "Engineering", "Business", "Law"}'),
('carnegie-mellon-university', 'Carnegie Mellon University', 'Pittsburgh', 'USA', 40.4428, -79.9430, 'https://picsum.photos/seed/carnegie-mellon-university/1200/800', 11.00, 62000, 'traditional_crucible', 'ruthless', 8, 4, 8, 10, '{"Computer Science", "Engineering", "Arts", "Business"}'),
('uc-berkeley', 'UC Berkeley', 'Berkeley', 'USA', 37.8715, -122.2595, 'https://picsum.photos/seed/uc-berkeley/1200/800', 11.40, 48000, 'global_hub', 'efficient', 9, 5, 8, 9, '{"Engineering", "Computer Science", "Social Sciences", "Natural Sciences"}'),

-- MENA
('kaust', 'KAUST', 'Thuwal', 'Saudi Arabia', 22.3095, 39.1044, 'https://picsum.photos/seed/kaust/1200/800', 25.00, 0, 'emerging_frontier', 'collaborative', 6, 5, 4, 10, '{"Engineering", "Biological Sciences", "Computer Science", "Earth Sciences"}'),
('aub', 'AUB', 'Beirut', 'Lebanon', 33.8988, 35.4812, 'https://picsum.photos/seed/aub/1200/800', 65.00, 22000, 'traditional_crucible', 'collaborative', 5, 8, 7, 4, '{"Medicine", "Engineering", "Business", "Arts"}'),
('american-university-of-sharjah', 'American University of Sharjah', 'Sharjah', 'UAE', 25.3112, 55.4907, 'https://picsum.photos/seed/american-university-of-sharjah/1200/800', 70.00, 25000, 'emerging_frontier', 'efficient', 4, 4, 7, 5, '{"Engineering", "Architecture", "Business", "Arts"}'),
('university-of-cape-town', 'University of Cape Town', 'Cape Town', 'South Africa', -33.9577, 18.4612, 'https://picsum.photos/seed/university-of-cape-town/1200/800', 50.00, 6000, 'traditional_crucible', 'collaborative', 5, 7, 7, 6, '{"Medicine", "Engineering", "Commerce", "Humanities"}'),
('koc-university', 'Koç University', 'Istanbul', 'Turkey', 41.2052, 29.0718, 'https://picsum.photos/seed/koc-university/1200/800', 10.00, 20000, 'emerging_frontier', 'efficient', 6, 5, 8, 6, '{"Business", "Engineering", "Social Sciences", "Medicine"}')
ON CONFLICT (slug) DO NOTHING;
