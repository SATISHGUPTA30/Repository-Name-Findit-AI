import { ReportForm } from "@/components/forms/ReportForm";
import { AlertTriangle } from "lucide-react";

export default function ReportLostPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-600/20 to-orange-600/20 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8 text-red-400" />
        </div>
        <h1 className="text-3xl font-bold text-white mb-3">Report Lost Item</h1>
        <p className="text-white/50 max-w-xl mx-auto">
          Provide as much detail as possible. Our AI will analyze your description
          and image to automatically match it with found items.
        </p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-xl">
        <ReportForm type="lost" />
      </div>
    </div>
  );
}
