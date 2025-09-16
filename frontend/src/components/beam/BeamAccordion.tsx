'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { StaticModelTab } from './StaticModelTab';
import { CrossSectionTab } from './CrossSectionTab';
import { DesignCriteriaTab } from './DesignCriteriaTab';
import { BeamFormData } from '@/app/beam/page';

interface BeamAccordionProps {
  formData: BeamFormData;
  setFormData: React.Dispatch<React.SetStateAction<BeamFormData>>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

interface AccordionTab {
  id: string;
  title: string;
  component: React.ComponentType<{
    formData: BeamFormData;
    setFormData: React.Dispatch<React.SetStateAction<BeamFormData>>;
  }>;
}

const ACCORDION_TABS: AccordionTab[] = [
  {
    id: 'static_model',
    title: 'Static model and loads',
    component: StaticModelTab,
  },
  {
    id: 'cross_section',
    title: 'Cross-section',
    component: CrossSectionTab,
  },
  {
    id: 'design_criteria',
    title: 'Design criteria',
    component: DesignCriteriaTab,
  },
];

export function BeamAccordion({ formData, setFormData, setActiveTab }: BeamAccordionProps) {
  const [expandedTabs, setExpandedTabs] = useState<Set<string>>(new Set());

  const toggleTab = (tabId: string) => {
    const newExpanded = new Set(expandedTabs);
    if (expandedTabs.has(tabId)) {
      newExpanded.delete(tabId);
    } else {
      newExpanded.add(tabId);
    }
    setExpandedTabs(newExpanded);
    setActiveTab(tabId);
  };

  return (
    <div className="space-y-2 p-4">
      {ACCORDION_TABS.map((tab) => {
        const isExpanded = expandedTabs.has(tab.id);
        const TabComponent = tab.component;

        return (
          <Card key={tab.id} className="border border-slate-200">
            <CardHeader className="p-3">
              <Button
                variant="ghost"
                onClick={() => toggleTab(tab.id)}
                className="w-full justify-between p-0 h-auto text-left"
              >
                <CardTitle className="text-base font-medium text-slate-900">
                  {tab.title}
                </CardTitle>
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
              </Button>
            </CardHeader>
            
            {isExpanded && (
              <CardContent className="pt-0 px-3 pb-4">
                <TabComponent 
                  formData={formData} 
                  setFormData={setFormData} 
                />
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}