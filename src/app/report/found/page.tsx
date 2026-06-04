import { ReportForm } from "@/components/forms/ReportForm";
import { CheckCircle } from "lucide-react";

export default function ReportFoundPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-400" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-3">Report Found Item</h1>
        <p className="text-white/50 max-w-xl mx-auto">
          Thanks for helping out! Our AI will analyze your uploaded image to generate tags
          and automatically find potential matches among lost items.
        </p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-xl">
        <ReportForm type="found" />
      </div>
    </div>
  );
}
