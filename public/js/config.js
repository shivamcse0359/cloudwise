// CloudWise: fictional ABES Cloud rate card, from problem statement page 1.
export const CONFIG = Object.freeze({
  utilization: 0.70, minInstances: 1, scaleUpDelay: 1, hoursPerDay: 24, daysPerMonth: 30,
  iaas: {
    small: { label: 'Small', capacity: 100, rate: 4, cpu: 2, ram: 4 },
    medium: { label: 'Medium', capacity: 200, rate: 8, cpu: 4, ram: 8 },
    large: { label: 'Large', capacity: 400, rate: 16, cpu: 8, ram: 16 }
  },
  reservedDiscount: 0.40, paas: { capacity: 150, rate: 6, maxScaleUp: 1 },
  saasPerUser: 150, onPrem: { capacity: 400, purchase: 240000, amortizationMonths: 36, upkeep: 3000 },
  storagePerGB: 2, transferPerGB: 5
});
export const TEMPLATES = {
  erp: { label: 'College ERP', traffic: [12,8,6,5,8,18,45,90,135,180,220,245,210,240,260,230,190,140,100,75,55,40,25,18] },
  food: { label: 'Food delivery', traffic: [40,22,12,8,10,18,35,65,90,95,120,190,320,290,160,130,125,180,300,420,360,210,120,65] },
  shop: { label: 'Online store', traffic: [18,12,10,8,10,18,32,55,78,100,120,135,145,140,150,160,190,240,300,330,280,190,110,55] },
  flat: { label: 'Steady workload', traffic: Array(24).fill(100) }
};
export const RULES = [
  { group: 'Service model', condition: 'OS-level control required', result: 'IaaS', reason: 'Customers control the guest OS, libraries and runtime.' },
  { group: 'Service model', condition: 'Ready-made software; no custom application or OS control', result: 'SaaS', reason: 'Pay per user and let the provider manage the application.' },
  { group: 'Service model', condition: 'Custom app without OS-level control', result: 'PaaS', reason: 'Deploy code while the provider manages the runtime and infrastructure.' },
  { group: 'Deployment model', condition: 'Data on campus + public-facing workloads', result: 'Hybrid Cloud', reason: 'Keep sensitive data privately on campus, while public workloads use the cloud.' },
  { group: 'Deployment model', condition: 'Data must stay on campus; no public workloads', result: 'Private Cloud', reason: 'Keep the infrastructure dedicated to the organization.' },
  { group: 'Deployment model', condition: 'Shared infrastructure across related institutions; no campus restriction', result: 'Community Cloud', reason: 'Organizations with common requirements share infrastructure.' },
  { group: 'Deployment model', condition: 'No campus or shared-institution restrictions', result: 'Public Cloud', reason: 'Use shared provider infrastructure with on-demand access.' }
];
