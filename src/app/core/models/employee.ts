export interface Employee {
  id: number;
  name: string;
  email: string;
  department: string;
  salary: number;
  isActive: boolean;
  skills: string[];
  attributes?: Record<string, string>;
}

export type EmployeeInput = Omit<Employee, 'id'>;
