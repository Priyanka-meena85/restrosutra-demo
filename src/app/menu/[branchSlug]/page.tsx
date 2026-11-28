import { use } from 'react';
import { CustomerMenuExperience } from '@/components/menu/CustomerMenuExperience';

export default function RestaurantOrBranchMenuPage({
  params,
}: {
  params: Promise<{ branchSlug: string }>;
}) {
  const { branchSlug } = use(params);
  const initialBranchSlug =
    branchSlug === 'spice-garden' ? 'purani-branch' : branchSlug;

  return (
    <CustomerMenuExperience
      branchSlug={initialBranchSlug}
      tableNum={1}
      allowBranchSwitch={true}
    />
  );
}
