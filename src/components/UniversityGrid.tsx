"use client";

import React from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { MapPin, Percent, Banknote, Sparkles } from "lucide-react";

// Mock Data
const universities = [
  {
    id: 1,
    name: "TU München",
    location: "Munich, Germany",
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=800&auto=format&fit=crop",
    acceptanceRate: "8%",
    tuition: "€0 / semester",
    vibe: "Highly Competitive, Tech-Focused",
  },
  {
    id: 2,
    name: "ETH Zurich",
    location: "Zurich, Switzerland",
    image: "https://images.unsplash.com/photo-1576485290814-1c72aa4bbb8e?q=80&w=800&auto=format&fit=crop",
    acceptanceRate: "27%",
    tuition: "CHF 730 / semester",
    vibe: "Rigorous, Research-Driven",
  },
  {
    id: 3,
    name: "Sorbonne University",
    location: "Paris, France",
    image: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?q=80&w=800&auto=format&fit=crop",
    acceptanceRate: "14%",
    tuition: "€277 / year",
    vibe: "Historic, Intellectually Intense",
  },
  {
    id: 4,
    name: "Imperial College",
    location: "London, UK",
    image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=800&auto=format&fit=crop",
    acceptanceRate: "15%",
    tuition: "£38,000 / year",
    vibe: "Global Hub, STEM-Obsessed",
  },
  {
    id: 5,
    name: "Politecnico di Milano",
    location: "Milan, Italy",
    image: "https://images.unsplash.com/photo-1570535352601-57e0e7a1adcb?q=80&w=800&auto=format&fit=crop",
    acceptanceRate: "29%",
    tuition: "€3,900 / year",
    vibe: "Design-Forward, Collaborative",
  },
  {
    id: 6,
    name: "UCL",
    location: "London, UK",
    image: "https://images.unsplash.com/photo-1503614472-8c93d56e92ce?q=80&w=800&auto=format&fit=crop",
    acceptanceRate: "12%",
    tuition: "£32,000 / year",
    vibe: "Progressive, Interdisciplinary",
  },
];

// Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 50 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 20,
    },
  },
};

const hoverSpring = {
  type: "spring" as const,
  stiffness: 100,
  damping: 20,
};

export default function UniversityGrid() {
  return (
    <section className="relative w-full border-t border-white/5 bg-[#050408] py-24 px-6 z-20">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12">
          <h2 className="text-3xl font-semibold tracking-tighter text-white mb-2">
            Top Picks for You
          </h2>
          <p className="text-white/50 tracking-tight">
            Based on your focus in Europe and the UK.
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {universities.map((uni) => (
            <motion.div
              key={uni.id}
              variants={cardVariants}
              whileHover="hover"
              className="group relative aspect-[3/4] w-full rounded-2xl overflow-hidden cursor-pointer"
            >
              {/* Background Image */}
              <motion.div
                variants={{
                  hover: { scale: 1.02, transition: hoverSpring },
                }}
                className="absolute inset-0 w-full h-full"
              >
                <Image
                  src={uni.image}
                  alt={uni.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
              </motion.div>

              {/* Heavy Dark Gradient Overlay (Resting State) */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#050408] via-[#050408]/60 to-transparent transition-opacity duration-500" />

              {/* Resting State Content */}
              <div className="absolute bottom-0 left-0 w-full p-6 flex flex-col justify-end z-10">
                <h3 className="text-2xl font-bold tracking-tight text-white mb-1 leading-none drop-shadow-md">
                  {uni.name}
                </h3>
                <div className="flex items-center gap-1.5 text-white/80 drop-shadow-md">
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="text-sm font-medium">{uni.location}</span>
                </div>
              </div>

              {/* Hover State: Glassmorphic Overlay (Netflix Reveal) */}
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  hover: { opacity: 1, y: 0, transition: hoverSpring },
                }}
                initial="hidden"
                className="absolute inset-x-0 bottom-0 p-6 pt-12 bg-gradient-to-t from-black/90 via-black/80 to-transparent backdrop-blur-md flex flex-col justify-end gap-3 z-20 border-t border-white/10"
              >
                <div className="flex items-center gap-3 text-white/90">
                  <Percent className="w-4 h-4 text-indigo-400" />
                  <span className="text-sm font-medium tracking-tight">
                    Acceptance Rate: {uni.acceptanceRate}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-white/90">
                  <Banknote className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm font-medium tracking-tight">
                    Avg. Tuition: {uni.tuition}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-white/90">
                  <Sparkles className="w-4 h-4 text-fuchsia-400" />
                  <span className="text-sm font-medium tracking-tight">
                    Vibe: {uni.vibe}
                  </span>
                </div>
              </motion.div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
