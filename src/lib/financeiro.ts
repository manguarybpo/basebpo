export type FinancialEntry = {
  id: string;
  clientId: string;
  type: "pagar" | "receber";
  description: string;
  counterparty: string;
  category: string;
  costCenter: string;
  due: string;
  amount: number;
  status: "pendente" | "recebido" | "pago" | "provisionado" | "atrasado";
  isReconciled: boolean;
  reconciledAccount?: string | undefined;
  reconciledDate?: string | undefined;
  accountId?: string | undefined;
  receipts?: string[] | undefined;
  attachment?: string | undefined;
  installment?: string | undefined;
};

export type ClientBankAccount = {
  id: string;
  clientId: string;
  bankName: string;
  type: "corrente" | "aplicacao" | "carteira" | "poupanca";
  code: string;
  agency: string;
  account: string;
  initialBalance: number;
};
