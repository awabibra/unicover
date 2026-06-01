import { University } from "../types/university";

export const universitiesDB: University[] = [
  {
    id: "tum-munich",
    name: "Technical University of Munich",
    location: "Munich, Germany",
    image: "https://images.unsplash.com/photo-1496309732348-3627f3f040ee?q=80&w=1000&auto=format&fit=crop",
    acceptanceRate: 8,
    annualTuition: 0,
    coreDisciplines: ["Artificial Intelligence", "Quantitative Finance", "Applied Physics"],
    ecosystemType: "global_hub",
    rigorLevel: "ruthless",
    trajectoryScores: { founder: 9, sovereign: 6, institutional: 8, deep_tech: 10 }
  },
  {
    id: "oxford",
    name: "University of Oxford",
    location: "Oxford, United Kingdom",
    image: "https://images.unsplash.com/photo-1541336032412-2048a678540d?q=80&w=2574&auto=format&fit=crop",
    acceptanceRate: 17,
    annualTuition: 11000,
    coreDisciplines: ["Philosophy", "Economics", "Law", "Classics"],
    ecosystemType: "traditional_crucible",
    rigorLevel: "collaborative",
    trajectoryScores: { founder: 5, sovereign: 10, institutional: 9, deep_tech: 4 }
  },
  {
    id: "cambridge",
    name: "University of Cambridge",
    location: "Cambridge, United Kingdom",
    image: "https://images.unsplash.com/photo-1594897030264-ab7d87efc473?q=80&w=2670&auto=format&fit=crop",
    acceptanceRate: 21,
    annualTuition: 11000,
    coreDisciplines: ["Mathematics", "Physics", "Computer Science", "Engineering"],
    ecosystemType: "traditional_crucible",
    rigorLevel: "ruthless",
    trajectoryScores: { founder: 7, sovereign: 8, institutional: 9, deep_tech: 9 }
  },
  {
    id: "eth-zurich",
    name: "ETH Zurich",
    location: "Zurich, Switzerland",
    image: "https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?q=80&w=1000&auto=format&fit=crop",
    acceptanceRate: 27,
    annualTuition: 1500,
    coreDisciplines: ["Robotics", "Architecture", "Earth Sciences", "Computer Science"],
    ecosystemType: "global_hub",
    rigorLevel: "ruthless",
    trajectoryScores: { founder: 8, sovereign: 5, institutional: 8, deep_tech: 10 }
  },
  {
    id: "stanford",
    name: "Stanford University",
    location: "Stanford, California",
    image: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=2000&auto=format&fit=crop",
    acceptanceRate: 4,
    annualTuition: 62000,
    coreDisciplines: ["Artificial Intelligence", "Business", "Venture Creation", "Human-Computer Interaction"],
    ecosystemType: "global_hub",
    rigorLevel: "collaborative",
    trajectoryScores: { founder: 10, sovereign: 4, institutional: 7, deep_tech: 9 }
  },
  {
    id: "mit",
    name: "Massachusetts Institute of Technology",
    location: "Cambridge, Massachusetts",
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=1000&auto=format&fit=crop",
    acceptanceRate: 4,
    annualTuition: 58000,
    coreDisciplines: ["Engineering", "Computer Science", "Economics", "Mathematics"],
    ecosystemType: "global_hub",
    rigorLevel: "ruthless",
    trajectoryScores: { founder: 9, sovereign: 6, institutional: 8, deep_tech: 10 }
  },
  {
    id: "kaust",
    name: "King Abdullah University of Science and Technology",
    location: "Thuwal, Saudi Arabia",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1000&auto=format&fit=crop",
    acceptanceRate: 10,
    annualTuition: 0,
    coreDisciplines: ["Energy", "Water", "Environment", "Food"],
    ecosystemType: "emerging_frontier",
    rigorLevel: "efficient",
    trajectoryScores: { founder: 6, sovereign: 10, institutional: 7, deep_tech: 8 }
  }
];
