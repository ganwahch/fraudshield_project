import TransactionList from "../../components/TransactionList";

export default function Transactions() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Transactions</h1>
      <TransactionList endpoint="/transactions/me" />
    </div>
  );
}
