import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, DollarSign, Activity, Calendar } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HighRisk = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHighRiskUsers();
  }, []);

  const fetchHighRiskUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/high-risk-users?limit=100`);
      setUsers(response.data.users);
    } catch (error) {
      console.error('Error fetching high-risk users:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6" data-testid="high-risk-page">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-8 w-8 text-red-500" />
        <div>
          <h1 className="text-4xl font-bold" data-testid="high-risk-title">High Risk Users</h1>
          <p className="text-muted-foreground">Users requiring immediate intervention</p>
        </div>
      </div>

      <Card className="bg-red-50 dark:bg-red-950 border-red-500" data-testid="high-risk-summary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Intervention Required
          </CardTitle>
          <CardDescription>
            {users.length} users identified with high churn probability
          </CardDescription>
        </CardHeader>
      </Card>

      {loading ? (
        <div className="text-center py-8" data-testid="high-risk-loading">Loading high-risk users...</div>
      ) : users.length === 0 ? (
        <Card data-testid="no-high-risk">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No high-risk users found. Run predictions first.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {users.map((user) => (
            <Card key={user.user_id} className="border-l-4 border-l-red-500" data-testid={`high-risk-user-${user.user_id}`}>
              <CardHeader>
                <CardTitle className="flex justify-between items-center">
                  <span>User #{user.user_id}</span>
                  <Badge variant="destructive" data-testid={`churn-prob-${user.user_id}`}>
                    {(user.predicted_churn_probability * 100).toFixed(1)}% Risk
                  </Badge>
                </CardTitle>
                <CardDescription>{user.country} • Age {user.age}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                      <span>Lifetime Value</span>
                    </div>
                    <p className="text-lg font-bold">${user.monetary.toFixed(2)}</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Activity className="h-4 w-4" />
                      <span>Frequency</span>
                    </div>
                    <p className="text-lg font-bold">{user.frequency} sessions</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Last Active</span>
                    </div>
                    <p className="text-lg font-bold">{user.recency} days ago</p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Activity className="h-4 w-4" />
                      <span>Avg Session</span>
                    </div>
                    <p className="text-lg font-bold">{user.avg_session_duration.toFixed(1)} min</p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t">
                  <h4 className="text-sm font-semibold mb-2">Risk Factors:</h4>
                  <div className="space-y-1 text-sm">
                    {user.recency > 30 && (
                      <p className="text-red-600">• Inactive for {user.recency} days</p>
                    )}
                    {user.frequency < 10 && (
                      <p className="text-red-600">• Low engagement ({user.frequency} sessions)</p>
                    )}
                    {user.monetary < 100 && (
                      <p className="text-red-600">• Low lifetime value (${user.monetary.toFixed(2)})</p>
                    )}
                    {user.support_tickets > 5 && (
                      <p className="text-red-600">• High support tickets ({user.support_tickets})</p>
                    )}
                  </div>
                </div>

                <Button className="w-full mt-4" variant="outline" data-testid={`action-btn-${user.user_id}`}>
                  Send Retention Offer
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default HighRisk;
