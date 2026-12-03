import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import EmployeeForm from "../Components/EmployeeForm";

function AddEmployee() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    // POST: Add new employee (with photo + certifications)
    const mutation = useMutation({
        mutationFn: async (newEmployee) => {
            const response = await api.post("/employees", newEmployee);
            return response.data;
        },

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["employees"] });
            navigate("/employees");
        }
    });

    const serverError = mutation.isError
        ? mutation.error?.response?.data?.error || "Unable to add employee. Is the backend running? (npm run server)"
        : "";

    return (
        <EmployeeForm
            mode="add"
            onSubmit={(payload) => mutation.mutate(payload)}
            onCancel={() => navigate("/employees")}
            isSubmitting={mutation.isPending}
            serverError={serverError}
        />
    );
}

export default AddEmployee;
