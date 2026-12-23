
import { useEffect, useState } from "react";

import {
    Bell,
    Clock,
    AlertTriangle,
    CheckCircle2,
    CalendarDays,
    RefreshCw
} from "lucide-react";

import api from "../api/axios";
import "./Notifications.css";


function formatDate(date) {

    if (!date) return "Not specified";

    const parts = String(date)
        .split("T")[0]
        .split("-");

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}


function Notifications() {

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    // FETCH NOTIFICATIONS

    const fetchNotifications = async () => {

        try {

            setLoading(true);

            const response = await api.get("/notifications");

            setNotifications(
                response.data.notifications || []
            );

            setError("");

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load notifications."
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchNotifications();

    }, []);


    // MARK AS READ

    const markAsRead = async (id) => {

        try {

            await api.put(`/notifications/${id}/read`);

            setNotifications(previous =>
                previous.map(item =>
                    item.notification_id === id
                        ? { ...item, is_read: 1 }
                        : item
                )
            );

        } catch (err) {

            setError("Unable to mark notification as read.");

        }

    };


    // NOTIFICATION TITLE

    const getTitle = (level) => {

        switch (level) {

            case "URGENT":
                return "Warranty Expiring Urgently";

            case "EXPIRED":
                return "Warranty Expired";

            default:
                return "Warranty Expiring Soon";

        }

    };


    // NOTIFICATION ICON

    const getIcon = (level) => {

        if (level === "EXPIRED" || level === "URGENT") {

            return <AlertTriangle size={21} />;

        }

        return <Clock size={21} />;

    };


    if (loading) {

        return (

            <div className="notifications-loading">

                <RefreshCw size={25} className="spin" />

                <p>Checking your warranties...</p>

            </div>

        );

    }


    return (

        <div className="notifications-page">

            <div className="notifications-header">

                <div>

                    <span>VAULTORA ALERT CENTER</span>

                    <h1>Notifications</h1>

                    <p>
                        Important updates about your warranties.
                    </p>

                </div>

                <div className="notification-total">

                    <Bell size={21} />

                    <strong>{notifications.length}</strong>

                    <span>Alerts</span>

                </div>

            </div>


            {error && (

                <div className="notification-error">

                    {error}

                    <button onClick={fetchNotifications}>
                        Retry
                    </button>

                </div>

            )}


            {!error && notifications.length === 0 && (

                <div className="notification-empty">

                    <CheckCircle2 size={45} />

                    <h3>You're all caught up!</h3>

                    <p>
                        No warranty expiry alerts at the moment.
                    </p>

                </div>

            )}


            <div className="notification-list">

                {notifications.map(item => (

                    <div
                        key={item.notification_id}
                        className={`notification-card ${
                            item.notification_level.toLowerCase()
                        } ${item.is_read ? "read" : "unread"}`}
                    >

                        <div className="notification-icon">

                            {getIcon(item.notification_level)}

                        </div>


                        <div className="notification-content">

                            <div className="notification-title">

                                <h3>
                                    {getTitle(item.notification_level)}
                                </h3>

                                <span className={
                                    item.is_read
                                        ? "read-label"
                                        : "unread-label"
                                }>

                                    {item.is_read ? "Read" : "Unread"}

                                </span>

                            </div>


                            <strong>
                                {item.product_name}
                            </strong>


                            <p>{item.message}</p>


                            <div className="notification-meta">

                                <span>

                                    <CalendarDays size={14} />

                                    Expiry: {formatDate(item.expiry_date)}

                                </span>


                                <span>

                                    {item.days_remaining < 0

                                        ? `${Math.abs(item.days_remaining)} days overdue`

                                        : item.days_remaining === 0

                                            ? "Expires today"

                                            : `${item.days_remaining} days remaining`

                                    }

                                </span>

                            </div>


                            {!item.is_read && (

                                <button
                                    className="mark-read"
                                    onClick={() =>
                                        markAsRead(item.notification_id)
                                    }
                                >

                                    Mark as read

                                </button>

                            )}

                        </div>

                    </div>

                ))}

            </div>

        </div>

    );

}


export default Notifications;
