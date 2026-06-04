import { Camera, Sparkles, Zap, Shield, Bell, Search } from "lucide-react";

const features = [
  {
    icon: Camera,
    title: "Smart Image Analysis",
    description:
      "Upload a photo and Gemini AI instantly identifies the item, generating smart tags, categories, and keywords for better searchability.",
    gradient: "from-purple-600 to-violet-600",
  },
  {
    icon: Sparkles,
    title: "AI Smart Matching",
    description:
      "Our AI compares lost items against found items in real-time, calculating similarity scores and providing detailed match explanations.",
    gradient: "from-blue-600 to-cyan-600",
  },
  {
    icon: Bell,
    title: "Match Alerts",
    description:
      "Get instant notifications when a potential match is found with confidence scores so you never miss a possible reunification.",
    gradient: "from-emerald-600 to-teal-600",
  },
  {
    icon: Search,
    title: "Smart Search",
    description:
      "Search by keywords, categories, colors, or AI-generated tags. Our intelligent search understands what you're looking for.",
    gradient: "from-amber-600 to-orange-600",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description:
      "Built with Firebase Authentication. Your data is secure, and only verified campus members can access the platform.",
    gradient: "from-red-600 to-rose-600",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description:
      "Built on Next.js 15 with real-time Firestore. Report items in seconds and get matches instantly with our optimized pipeline.",
    gradient: "from-indigo-600 to-purple-600",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Features
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Powered by{" "}
            <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              Cutting-Edge AI
            </span>
          </h2>
          <p className="text-white/40 max-w-xl mx-auto">
            Everything you need to find lost items on campus, powered by
            Google&apos;s Gemini AI
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group rounded-2xl bg-white/[0.02] border border-white/[0.06] p-6 hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-500 hover:-translate-y-1 hover:shadow-xl"
            >
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500`}
              >
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-white/40 text-sm leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
