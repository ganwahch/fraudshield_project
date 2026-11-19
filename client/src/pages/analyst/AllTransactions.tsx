import TransactionList from "../../components/TransactionList";

export default function AllTransactions() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">All Transactions</h1>
      <TransactionList endpoint="/transactions" showOwner />
    </div>
  );
}
