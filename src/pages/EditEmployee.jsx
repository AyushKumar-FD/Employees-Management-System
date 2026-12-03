import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { useParams, useNavigate } from "react-router-dom";

import LottieAnimation from "../Components/LottieAnimation";
import api from "../services/api";
import EmployeeForm from "../Components/EmployeeForm";

function EditEmployee() {

    const { id } = useParams();

    const navigate = useNavigate();
    const queryClient = useQueryClient();

    // GET: Fetch employee details
    const { data, isLoading, isError } = useQuery({

        queryKey: ["employee", id],

        queryFn: async () => {
            const response = await api.get(`/employees/${id}`);
            return response.data;
        }
    });

    // PUT: Update employee
    const mutation = useMutation({

        mutationFn: async (updatedEmployee) => {
            const response = await api.put(`/employees/${id}`, updatedEmployee);
            return response.data;
        },

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["employees"] });
            queryClient.invalidateQueries({ queryKey: ["employee", id] });
            navigate("/employees");
        }
    });

    if (isLoading) return <div className="status-banner"><LottieAnimation name="loader" size={84} /><h2>Loading employee details...</h2></div>;

    if (isError) return <div className="status-banner"><h2>Error loading employee details!</h2></div>;

    const serverError = mutation.isError
        ? mutation.error?.response?.data?.error || "Unable to update employee!"
        : "";

    return (
        <EmployeeForm
            mode="edit"
            initial={data}
            onSubmit={(payload) => mutation.mutate(payload)}
            onCancel={() => navigate("/employees")}
            isSubmitting={mutation.isPending}
            serverError={serverError}
        />
    );
}

export default EditEmployee;
