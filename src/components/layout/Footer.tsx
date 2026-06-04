import { Sparkles, Heart } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-black/20 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                FindIt AI
              </span>
            </div>
            <p className="text-white/50 text-sm max-w-md leading-relaxed">
              AI-powered Lost & Found platform for college campuses. Report lost
              items, find what you&apos;re looking for, and let our AI do the
              matching.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white/80 font-semibold mb-4 text-sm uppercase tracking-wider">
              Quick Links
            </h3>
            <div className="flex flex-col gap-2">
              <Link
                href="/dashboard"
                className="text-white/50 hover:text-white/80 text-sm transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/report/lost"
                className="text-white/50 hover:text-white/80 text-sm transition-colors"
              >
                Report Lost Item
              </Link>
              <Link
                href="/report/found"
                className="text-white/50 hover:text-white/80 text-sm transition-colors"
              >
                Report Found Item
              </Link>
            </div>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white/80 font-semibold mb-4 text-sm uppercase tracking-wider">
              Support
            </h3>
            <div className="flex flex-col gap-2">
              <span className="text-white/50 text-sm">
                contact@finditai.com
              </span>
              <span className="text-white/50 text-sm">
                Campus Help Desk
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/5 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/30 text-xs">
            © {new Date().getFullYear()} FindIt AI. Built for hackathons with{" "}
            <Heart className="w-3 h-3 inline text-red-400" />
          </p>
          <div className="flex items-center gap-4">
            <span className="text-white/30 text-xs">
              Powered by Gemini AI + Firebase
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
