import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, ExternalLink, FileText, Building2, Rocket, Lock, FileSignature, Leaf, TrendingUp, Users, Globe } from "lucide-react";

const VentureStudio = () => {
  const projects = [
    {
      name: "MoonKit",
      sector: "Web3 Growth Infrastructure",
      stage: "Seed Preparation",
      status: "SAFE Round / Token Offering Q4 2025",
      tagline: "No-code growth engine for Web3 startups",
      description: "MoonKit is a no-code growth engine for Web3 startups and DAOs, enabling token-based referral and viral user acquisition campaigns without intermediaries. It combines on-chain trust, identity verification, and real-time analytics into a single platform.",
      thesis: "MoonKit transforms user acquisition by replacing centralized referral networks with transparent, automated, smart contract-based incentives.",
      metrics: [
        "100+ pilot campaigns",
        "1.1 K-factor achieved in 20% of campaigns",
        "<1% fraud rate"
      ],
      links: {
        portal: "#moonkit-portal",
        website: null,
        whitepaper: null,
        deck: null
      },
      icon: Rocket,
      color: "from-blue-500 to-cyan-500"
    },
    {
      name: "Afterly",
      sector: "Digital Legacy & Data Protection",
      stage: "Pre-Seed",
      status: "Currently Raising",
      tagline: "Built to Outlast You",
      description: "Afterly is the digital legacy operating system for the post-human era. It enables secure, quantum-resistant storage of digital assets, messages, and estate documents, ensuring seamless transfer of ownership and memory beyond one's lifetime.",
      thesis: "Afterly solves the $5.6B problem of lost digital assets through the first platform that seamlessly integrates traditional estate planning with cryptocurrency security, tokenized assets, and AI-powered smart contracts.",
      metrics: [
        "$45B digital legacy market",
        "73M crypto holders",
        "Quantum-proof security"
      ],
      links: {
        portal: "#afterly-portal",
        website: "https://afterly.life",
        whitepaper: "https://docs.google.com/document/d/1gFZ6e9952p2ix-1SxpzU7KCQZ8B1IKe5G9XfPegZQFc/edit?usp=sharing",
        deck: "https://drive.google.com/file/d/1iI__bg6FMJuCzKtix78Nc-4cC5rFBdC-/view?usp=sharing"
      },
      icon: Lock,
      color: "from-purple-500 to-pink-500"
    },
    {
      name: "StartThisUp",
      sector: "LegalTech / Web3 Compliance",
      stage: "MVP Build",
      status: "Available Soon",
      tagline: "AI-driven legal automation for blockchain founders",
      description: "StartThisUp simplifies the legal journey for blockchain founders with AI-driven document automation and cross-jurisdictional compliance tools. It replaces fragmented legal workflows with a unified digital counsel layer.",
      thesis: "Every Web3 founder should launch globally with one click. StartThisUp automates incorporation, SAFE/SAFT drafting, and compliance monitoring with a contextual AI assistant.",
      metrics: [
        "Delaware DAO LLC automation",
        "Token warrant generator",
        "API-based KYC/AML verification"
      ],
      links: {
        portal: "#startthisup-portal",
        website: null,
        whitepaper: null,
        deck: null
      },
      icon: FileText,
      color: "from-green-500 to-emerald-500"
    },
    {
      name: "SignChain",
      sector: "Web3 Document Execution",
      stage: "Concept / Early Development",
      status: "Available Soon",
      tagline: "Blockchain-backed digital signatures",
      description: "SignChain introduces blockchain-backed digital signatures, enabling decentralized contract execution, traceability, and immutable verification for the emerging AI + Web3 economy.",
      thesis: "Smart contract execution must align with legal enforceability. SignChain bridges cryptographic proof with real-world contract law, enabling institutional-grade agreements for decentralized organizations.",
      metrics: [
        "Integrates with StartThisUp",
        "Uses Afterly encryption",
        "Connects with MoonKit wallet ID"
      ],
      links: {
        portal: "#signchain-portal",
        website: null,
        whitepaper: null,
        deck: null
      },
      icon: FileSignature,
      color: "from-orange-500 to-red-500"
    }
  ];

  const extendedProjects = [
    {
      name: "Biochar Network",
      category: "Climate Infrastructure",
      focus: "Tokenized durable carbon removal via biochar",
      status: "Available Soon",
      icon: Leaf,
      color: "from-green-600 to-teal-600"
    },
    {
      name: "Capmagic",
      category: "Financial Automation",
      focus: "AI capital strategy platform for founders",
      status: "Available Soon",
      icon: TrendingUp,
      color: "from-yellow-500 to-orange-500"
    },
    {
      name: "Swarmy",
      category: "Web3 Social & Incentives",
      focus: "Crowd-coordination network for collective action",
      status: "Available Soon",
      icon: Users,
      color: "from-indigo-500 to-blue-500"
    },
    {
      name: "RWAL3",
      category: "Real World Assets",
      focus: "RWA tokenization of carbon and biochar",
      status: "Available Soon",
      icon: Globe,
      color: "from-cyan-500 to-blue-600"
    }
  ];

  return (
    <div className="min-h-screen bg-background pt-32 pb-16">
      <div className="container mx-auto px-6 pt-16">
        <div className="max-w-4xl mx-auto mb-16 text-center" style={{ paddingTop: '100px' }}>
          <Badge className="mb-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white border-none">
            Venture Studio
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent">
            Formless Creature Venture Studio
          </h1>
          <p className="text-xl text-white/70 mb-8 leading-relaxed">
            Building, funding, and launching high-integrity ventures across blockchain, AI, and sustainability.
            Each project operates as an independent company with shared technical infrastructure, legal foundation,
            and venture design methodology.
          </p>
          <div className="inline-block p-6 bg-white/5 backdrop-blur-sm rounded-lg border border-white/10">
            <p className="text-lg text-white/90 font-medium">
              Our mission is to accelerate the next generation of ethical, interoperable systems—projects that can
              scale responsibly while maintaining transparency and impact.
            </p>
          </div>
        </div>

        <div className="mb-20">
          <h2 className="text-3xl font-bold mb-8 text-center text-white">Core Portfolio</h2>
          <div className="grid gap-8 md:grid-cols-2">
            {projects.map((project, index) => {
              const Icon = project.icon;
              return (
                <Card key={index} className="bg-white/5 backdrop-blur-sm border-white/10 hover:border-white/20 transition-all duration-300 group">
                  <CardHeader>
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-lg bg-gradient-to-br ${project.color} bg-opacity-10`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <Badge variant="outline" className="border-white/20 text-white/70">
                        {project.stage}
                      </Badge>
                    </div>
                    <CardTitle className="text-2xl mb-2 text-white group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:bg-clip-text group-hover:from-blue-400 group-hover:to-purple-400 transition-all">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="text-white/60 text-sm mb-2">
                      {project.sector}
                    </CardDescription>
                    <p className="text-sm font-medium text-white/80 italic">
                      {project.tagline}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-white/70 mb-3 leading-relaxed">
                        {project.description}
                      </p>
                      <div className="p-4 bg-white/5 rounded-lg border border-white/10 mb-3">
                        <p className="text-sm font-semibold text-white/90 mb-2">Core Thesis</p>
                        <p className="text-sm text-white/70 leading-relaxed">
                          {project.thesis}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-white/90 mb-2">Key Metrics</p>
                      <ul className="space-y-1">
                        {project.metrics.map((metric, i) => (
                          <li key={i} className="text-sm text-white/70 flex items-center">
                            <ArrowRight className="w-3 h-3 mr-2 text-blue-400" />
                            {metric}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-white/10">
                      <p className="text-sm font-semibold text-white/90 mb-3">Investment Status</p>
                      <Badge className={`mb-4 ${project.status.includes('Currently Raising') ? 'bg-green-500/20 text-green-300 border-green-500/30' : 'bg-blue-500/20 text-blue-300 border-blue-500/30'}`}>
                        {project.status}
                      </Badge>

                      <div className="flex flex-wrap gap-2">
                        {project.links.website && (
                          <Button variant="outline" size="sm" asChild className="border-white/20 hover:bg-white/10">
                            <a href={project.links.website} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Website
                            </a>
                          </Button>
                        )}
                        {project.links.whitepaper && (
                          <Button variant="outline" size="sm" asChild className="border-white/20 hover:bg-white/10">
                            <a href={project.links.whitepaper} target="_blank" rel="noopener noreferrer">
                              <FileText className="w-4 h-4 mr-2" />
                              Whitepaper
                            </a>
                          </Button>
                        )}
                        {project.links.deck && (
                          <Button variant="outline" size="sm" asChild className="border-white/20 hover:bg-white/10">
                            <a href={project.links.deck} target="_blank" rel="noopener noreferrer">
                              <FileText className="w-4 h-4 mr-2" />
                              Pitch Deck
                            </a>
                          </Button>
                        )}
                        <Button variant="outline" size="sm" className="border-white/20 hover:bg-white/10" disabled>
                          <Building2 className="w-4 h-4 mr-2" />
                          Investor Portal
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="mb-16">
          <h2 className="text-3xl font-bold mb-8 text-center text-white">Extended Portfolio</h2>
          <p className="text-center text-white/60 mb-8 max-w-2xl mx-auto">
            Each of the following is incubated under the Formless Creature Venture Studio and will launch
            independent investor portals in 2026.
          </p>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {extendedProjects.map((project, index) => {
              const Icon = project.icon;
              return (
                <Card key={index} className="bg-white/5 backdrop-blur-sm border-white/10 hover:border-white/20 transition-all duration-300 group">
                  <CardHeader>
                    <div className={`p-3 rounded-lg bg-gradient-to-br ${project.color} bg-opacity-10 mb-4 w-fit`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="text-xl mb-2 text-white group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:bg-clip-text group-hover:from-blue-400 group-hover:to-purple-400 transition-all">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="text-white/60 text-sm mb-2">
                      {project.category}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-white/70 mb-4 leading-relaxed">
                      {project.focus}
                    </p>
                    <Badge variant="outline" className="border-white/20 text-white/70">
                      {project.status}
                    </Badge>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="max-w-3xl mx-auto">
          <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm border-white/20">
            <CardHeader>
              <CardTitle className="text-2xl text-white text-center">Contact & Investor Access</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-sm text-white/60 mb-1">Investor Relations</p>
                  <a href="mailto:investors@formlesscreature.com" className="text-white hover:text-blue-400 transition-colors">
                    investors@formlesscreature.com
                  </a>
                </div>
                <div>
                  <p className="text-sm text-white/60 mb-1">Location</p>
                  <p className="text-white">Los Angeles / Global</p>
                </div>
              </div>
              <div className="pt-4 border-t border-white/10">
                <p className="text-sm text-white/70 text-center leading-relaxed">
                  Confidential materials are accessible to accredited investors upon request.
                  Each project's investor portal includes Executive Summaries, Financial Models, SAFE Terms,
                  and Data Room documentation aligned with institutional due diligence standards.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VentureStudio;
