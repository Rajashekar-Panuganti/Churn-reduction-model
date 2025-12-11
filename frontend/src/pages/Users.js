import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Users = () => {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const limit = 50;

  useEffect(() => {
    fetchUsers();
  }, [page]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/users?skip=${page * limit}&limit=${limit}`);
      setUsers(response.data.users);
      setTotal(response.data.total);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadge = (riskLevel) => {
    if (!riskLevel) return <Badge variant="outline">Unknown</Badge>;
    
    const variants = {
      high: 'destructive',
      medium: 'default',
      low: 'secondary'
    };
    
    return <Badge variant={variants[riskLevel]} data-testid={`risk-badge-${riskLevel}`}>{riskLevel.toUpperCase()}</Badge>;
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 p-6" data-testid="users-page">
      <div>
        <h1 className="text-4xl font-bold mb-2" data-testid="users-title">User Management</h1>
        <p className="text-muted-foreground">Browse and analyze user churn predictions</p>
      </div>

      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground" data-testid="users-count">
          Showing {page * limit + 1} - {Math.min((page + 1) * limit, total)} of {total.toLocaleString()} users
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            data-testid="prev-page-btn"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => p + 1)}
            disabled={page >= totalPages - 1}
            data-testid="next-page-btn"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8" data-testid="users-loading">Loading users...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {users.map((user) => (
            <Card key={user.user_id} data-testid={`user-card-${user.user_id}`}>
              <CardHeader>
                <CardTitle className="flex justify-between items-center">
                  <span className="text-lg">User #{user.user_id}</span>
                  {getRiskBadge(user.predicted_risk_level)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Churn Probability:</span>
                    <span className="font-bold">
                      {user.predicted_churn_probability
                        ? `${(user.predicted_churn_probability * 100).toFixed(1)}%`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Country:</span>
                    <span className="font-medium">{user.country}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monetary:</span>
                    <span className="font-medium">${user.monetary.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Frequency:</span>
                    <span className="font-medium">{user.frequency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Recency:</span>
                    <span className="font-medium">{user.recency} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <Badge variant={user.churned === 1 ? 'destructive' : 'secondary'}>
                      {user.churned === 1 ? 'Churned' : 'Active'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Users;
