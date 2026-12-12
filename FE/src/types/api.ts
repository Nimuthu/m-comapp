// Every Hercey API reply has this shape; each endpoint adds its own extra fields.
export type ApiResponse = {
  status: boolean;
  message: string;
};
