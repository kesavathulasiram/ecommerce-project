import axios from "axios";

const API = axios.create({
    baseURL: "https://ecommerce-project-ft9y.onrender.com/api"
});

export default API;