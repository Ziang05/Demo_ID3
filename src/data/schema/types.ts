export type VerificationStatus = 'verified' | 'authored' | 'needs-review';
export interface Source { title: string; url: string; notes: string }
export interface Feature {
  key: string;
  label: string;
  question: string;
  values: string[];
  description: string;
}
export interface Sample {
  id: string;
  label: string;
  attributes: Record<string, string>;
  icon?: string;
  difficulty?: string;
  verification?: { status: VerificationStatus; notes: string };
}
export interface Dataset {
  domain: { id: string; name: string; description: string };
  features: Feature[];
  samples: Sample[];
  provenance: { kind: 'authored' | 'reference' | 'benchmark'; sources: Source[]; conventions: string[]; notes: string };
}
