type Notice = {
  id: number;
  subject: string;
  body: string;
  recipient: string;
  state: string;
  created: string;
  unread: boolean;
};
export type Inbox = { items: Notice[]; unread: number; live: boolean };
