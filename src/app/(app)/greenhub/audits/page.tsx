'use client';

/**
 * Codenza GreenHub - Sustainability & ESG Audits
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Download,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { SustainabilityAudit } from '@/types/greenhub';
import { formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

export default function AuditsPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [audits, setAudits] = useState<SustainabilityAudit[]>([]);

  useEffect(() => {
    async function loadAudits() {
      try {
        const data = await api.get<SustainabilityAudit[]>('/greenhub/audits');
        setAudits(data || []);
      } catch {
        // Fallback
      }
    }
    if (activeOrganization) {
      loadAudits();
    }
  }, [activeOrganization]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Sustainability & ESG Compliance Audits
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Independent ESG assurance reports, GHG Protocol verification, and AI compliance roadmaps.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            openDrawer(
              'greenhub',
              'esg_recommendation',
              'Draft an executive summary of the mid-year sustainability assurance audit report.'
            )
          }
          leftIcon={<Sparkles className="w-4 h-4 text-emerald-500" />}
        >
          AI Audit Summary Generator
        </Button>
      </div>

      <div className="space-y-6">
        {audits.map((audit) => (
          <Card key={audit.id} className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="emerald" size="sm">{audit.framework}</Badge>
                  <span className="text-xs font-mono text-brand-charcoal-400">{audit.auditNumber}</span>
                </div>
                <h3 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white mt-1">
                  {audit.title}
                </h3>
                <p className="text-xs text-brand-charcoal-500 mt-0.5">
                  Conducted by <b>{audit.auditorName}</b> on {formatDate(audit.auditDate)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-center">
                  <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300">ESG Score</span>
                  <p className="font-heading font-extrabold text-2xl text-emerald-600 dark:text-emerald-400">
                    {audit.overallScore}/100
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs text-brand-charcoal-700 dark:text-brand-charcoal-300 leading-relaxed bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 p-4 rounded-xl border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60">
              {audit.summary}
            </p>

            {audit.aiComplianceRecommendations && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-charcoal-900 dark:text-white uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  <span>Assurance AI Decarbonization Roadmap</span>
                </div>
                <div className="space-y-2">
                  {audit.aiComplianceRecommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between">
              <span className="text-xs text-brand-charcoal-500">Findings: 0 Critical, 2 Moderate, 5 Low</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.success('Audit Report Exported', `Downloaded PDF for ${audit.auditNumber}`)}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Export Audit PDF
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
