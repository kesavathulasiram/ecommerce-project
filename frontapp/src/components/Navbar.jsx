import { Link, useNavigate } from "react-router-dom";

const Navbar = () => {

    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem("user"));

    const handleLogout = () => {

        localStorage.removeItem("user");

        navigate("/login");

        window.location.reload();
    };
    console.log(JSON.parse(localStorage.getItem("user")));

    return (

        <nav className="navbar navbar-expand-lg navbar-dark bg-dark">

            <div className="container">

                <Link className="navbar-brand" to="/">
                    E-Commerce
                </Link>

                <div className="collapse navbar-collapse">

                    <ul className="navbar-nav ms-auto">

                        <li className="nav-item">
                            <Link className="nav-link" to="/">
                                Home
                            </Link>
                        </li>

                        <li className="nav-item">
                            {user?.role === "ADMIN" && (
                                <Link className="nav-link" to="/products">
                                    Products
                                </Link>
                            )}
                        </li>
                        <li className="nav-item">
                            {user?.role === "ADMIN" && (
                                <Link className="nav-link" to="/dashboard">
                                    Dashboard
                                </Link>
                            )}
                        </li>
                        <li className="nav-item">
                            {user?.role === "ADMIN" && (
                                <Link className="nav-link" to="/admin/orders">
                                    Admin Orders
                                </Link>
                            )}
                        </li>

                        {user && user.role !== "ADMIN" && (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/cart">
                                        Cart
                                    </Link>
                                </li>

                                <li className="nav-item">
                                    <Link className="nav-link" to="/orders">
                                        Orders
                                    </Link>
                                </li>
                            </>
                        )}
                        {user && (
                            <>
                                <li className="nav-item">
                                    <span className="nav-link">
                                        Welcome {user.name}
                                    </span>
                                </li>

                                <li className="nav-item">
                                    <button
                                        className="btn btn-danger ms-2"
                                        onClick={handleLogout}
                                    >
                                        Logout
                                    </button>
                                </li>
                            </>
                        )}
                        {
                            !user && (
                                <>
                                    <li className="nav-item">
                                        <Link className="nav-link" to="/login">
                                            Login
                                        </Link>
                                    </li>

                                    <li className="nav-item">
                                        <Link className="nav-link" to="/register">
                                            Register
                                        </Link>
                                    </li>
                                </>
                            )
                        }

                    </ul>

                </div>

            </div>

        </nav>
    );
};

export default Navbar;