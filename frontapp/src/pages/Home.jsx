import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCard";
import API from "../services/api";
import { Button, Stack } from "@mui/material";
const Home = () => {

    const [products, setProducts] = useState([])
    const [keyword, setKeyword] = useState("")
    const [category, setCategory] = useState("All");



    const getProducts = async () => {

        try {

            let response;

            if (keyword.trim() !== "") {

                response = await API.get(`/products/search?keyword=${keyword}`);

            } else if (category !== "All") {

                response = await API.get(`/products/category?category=${category}`);

            } else {

                response = await API.get("/products");

            }

            setProducts(response.data);

        } catch (error) {

            console.log(error);

        }

    };

       useEffect(() => {

        getProducts()

    }, [keyword, category])
    return (

        <div className="container mt-4">

            <h2 className="text-center mb-4">
                Our Products
            </h2>
            <div className="mb-4">
                <input
                    type="text"
                    className="form-control"
                    placeholder="🔍 Search Products..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                />
            </div>
            <Stack
                direction="row"
                spacing={2}
                sx={{ mb: 4, flexWrap: "wrap" }}
            >

                <Button
                    variant={category === "All" ? "contained" : "outlined"}
                    onClick={() => setCategory("All")}
                >
                    All
                </Button>

                <Button
                    variant={category === "Electronics" ? "contained" : "outlined"}
                    onClick={() => setCategory("Electronics")}
                >
                    Electronics
                </Button>

                <Button
                    variant={category === "Fashion" ? "contained" : "outlined"}
                    onClick={() => setCategory("Fashion")}
                >
                    Fashion
                </Button>

                <Button
                    variant={category === "Shoes" ? "contained" : "outlined"}
                    onClick={() => setCategory("Shoes")}
                >
                    Shoes
                </Button>

                <Button
                    variant={category === "Accessories" ? "contained" : "outlined"}
                    onClick={() => setCategory("Accessories")}
                >
                    Accessories
                </Button>

                <Button
                    variant={category === "Home" ? "contained" : "outlined"}
                    onClick={() => setCategory("Home")}
                >
                    Home
                </Button>

                <Button
                    variant={category === "Furniture" ? "contained" : "outlined"}
                    onClick={() => setCategory("Furniture")}
                >
                    Furniture
                </Button>

            </Stack>
            <div className="row">

                {
                    products.map((product) => (

                        <ProductCard
                            key={product.id}
                            product={product}

                        />

                    ))
                }

            </div>

        </div>

    );
};

export default Home;