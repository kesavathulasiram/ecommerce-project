import { useRef, useState } from "react";
import API from "../services/api";

import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Paper,
  Box
} from "@mui/material";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

import Inventory2Icon from "@mui/icons-material/Inventory2";
import PeopleIcon from "@mui/icons-material/People";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import DashboardIcon from "@mui/icons-material/Dashboard";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

const Dashboard = () => {

  const [data, setData] = useState({
    totalProducts: 0,
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    lowStockProducts: 0
  });

  const [categoryData, setCategoryData] = useState([]);

  const COLORS = [
    "#1976d2",
    "#2e7d32",
    "#ed6c02",
    "#9c27b0",
    "#d81b60",
    "#00897b",
    "#6d4c41"
  ];

  const revenueData = [
    { month: "Jan", revenue: 12000 },
    { month: "Feb", revenue: 18000 },
    { month: "Mar", revenue: 15000 },
    { month: "Apr", revenue: 25000 },
    { month: "May", revenue: 21000 },
    { month: "Jun", revenue: 28000 }
  ];


  const getDashboard = async () => {

    try {

      const response = await API.get("/dashboard");

      setData(response.data);

    } catch (error) {

      console.log(error);

    }

  };

  const getCategoryData = async () => {

    try {

      const response = await API.get("/products/category-count");

      const chartData = response.data.map(item => ({
        name: item[0],
        value: item[1]
      }));

      setCategoryData(chartData);

    } catch (error) {

      console.log(error);

    }

  };

    useRef(() => {
    getDashboard();
    getCategoryData();
  }, []);

  return (

    <Container sx={{ mt: 4 }}>
            <Paper
        elevation={4}
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 4,
          background: "linear-gradient(90deg,#1976d2,#42a5f5)",
          color: "#fff"
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center"
          }}
        >
          <DashboardIcon sx={{ fontSize: 50, mr: 2 }} />

          <Box>
            <Typography variant="h4" fontWeight="bold">
              Admin Dashboard
            </Typography>

            <Typography variant="subtitle1">
              Welcome back! Manage your store efficiently.
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Grid container spacing={3}>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card
            sx={{
              bgcolor: "#1976d2",
              color: "#fff",
              borderRadius: 4,
              boxShadow: 6,
              transition: ".3s",
              "&:hover": {
                transform: "translateY(-8px)",
                boxShadow: 12
              }
            }}
          >
            <CardContent>
              <Inventory2Icon sx={{ fontSize: 55, mb: 2 }} />

              <Typography variant="h6">
                Total Products
              </Typography>

              <Typography variant="h3" fontWeight="bold">
                {data.totalProducts}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card
            sx={{
              bgcolor: "#2e7d32",
              color: "#fff",
              borderRadius: 4,
              boxShadow: 6,
              transition: ".3s",
              "&:hover": {
                transform: "translateY(-8px)",
                boxShadow: 12
              }
            }}
          >
            <CardContent>
              <PeopleIcon sx={{ fontSize: 55, mb: 2 }} />

              <Typography variant="h6">
                Total Users
              </Typography>

              <Typography variant="h3" fontWeight="bold">
                {data.totalUsers}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card
            sx={{
              bgcolor: "#ed6c02",
              color: "#fff",
              borderRadius: 4,
              boxShadow: 6,
              transition: ".3s",
              "&:hover": {
                transform: "translateY(-8px)",
                boxShadow: 12
              }
            }}
          >
            <CardContent>
              <ShoppingCartIcon sx={{ fontSize: 55, mb: 2 }} />

              <Typography variant="h6">
                Total Orders
              </Typography>

              <Typography variant="h3" fontWeight="bold">
                {data.totalOrders}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 6 }}>
          <Card
            sx={{
              bgcolor: "#9c27b0",
              color: "#fff",
              borderRadius: 4,
              boxShadow: 6,
              transition: ".3s",
              "&:hover": {
                transform: "translateY(-8px)",
                boxShadow: 12
              }
            }}
          >
            <CardContent>
              <CurrencyRupeeIcon sx={{ fontSize: 55, mb: 2 }} />

              <Typography variant="h6">
                Total Revenue
              </Typography>

              <Typography variant="h3" fontWeight="bold">
                ₹{data.totalRevenue}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 6 }}>
          <Card
            sx={{
              bgcolor: "#d32f2f",
              color: "#fff",
              borderRadius: 4,
              boxShadow: 6,
              transition: ".3s",
              "&:hover": {
                transform: "translateY(-8px)",
                boxShadow: 12
              }
            }}
          >
            <CardContent>
              <WarningAmberIcon sx={{ fontSize: 55, mb: 2 }} />

              <Typography variant="h6">
                Low Stock Products
              </Typography>

              <Typography variant="h3" fontWeight="bold">
                {data.lowStockProducts}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

      </Grid>      <Grid container spacing={4} sx={{ mt: 2 }}>

        {/* Pie Chart */}

        <Grid size={{ xs: 12, md: 6 }}>

          <Paper
            elevation={5}
            sx={{
              p: 3,
              borderRadius: 4
            }}
          >

            <Typography
              variant="h6"
              fontWeight="bold"
              mb={2}
            >
              Products by Category
            </Typography>

            <ResponsiveContainer
              width="100%"
              height={350}
            >

              <PieChart>

                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  label
                >

                  {categoryData.map((entry, index) => (

                    <Cell
                      key={index}
                      fill={COLORS[index % COLORS.length]}
                    />

                  ))}

                </Pie>

                <Tooltip />

                <Legend />

              </PieChart>

            </ResponsiveContainer>

          </Paper>

        </Grid>

        {/* Revenue Chart */}

        <Grid size={{ xs: 12, md: 6 }}>

          <Paper
            elevation={5}
            sx={{
              p: 3,
              borderRadius: 4
            }}
          >

            <Typography
              variant="h6"
              fontWeight="bold"
              mb={2}
            >
              Monthly Revenue
            </Typography>

            <ResponsiveContainer
              width="100%"
              height={350}
            >

              <BarChart data={revenueData}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="month" />

                <YAxis />

                <Tooltip />

                <Bar
                  dataKey="revenue"
                  fill="#1976d2"
                  radius={[8, 8, 0, 0]}
                />

              </BarChart>

            </ResponsiveContainer>

          </Paper>

        </Grid>

      </Grid>

    </Container>

  );

};

export default Dashboard;