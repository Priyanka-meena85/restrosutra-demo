import { use } from 'react';
import { CustomerMenuExperience } from '@/components/menu/CustomerMenuExperience';

export default function TableMenuPage({
  params,
}: {
  params: Promise<{ branchSlug: string; tableNumber: string }>;
}) {
  const { branchSlug, tableNumber } = use(params);
  const tableNum = parseInt(tableNumber, 10) || 1;

  return (
    <CustomerMenuExperience
      branchSlug={branchSlug}
      tableNum={tableNum}
      allowBranchSwitch={false}
    />
  );
}
