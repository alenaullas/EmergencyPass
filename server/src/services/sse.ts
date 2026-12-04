import { Response } from 'express';
import { UserRole } from '@emergency-pass/shared';

export interface SSEClient {
  id: string;
  userId: string;
  role: UserRole;
  hospitalId?: string | null;
  policeStationId?: string | null;
  res: Response;
}

class SSEManager {
  private clients: Map<string, SSEClient> = new Map();

  addClient(client: SSEClient) {
    this.clients.set(client.id, client);
    // Send initial connected event
    client.res.write(`data: ${JSON.stringify({ type: 'CONNECTED', clientId: client.id })}\n\n`);
  }

  removeClient(clientId: string) {
    this.clients.delete(clientId);
  }

  broadcast(event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      try {
        client.res.write(payload);
      } catch (err) {
        this.clients.delete(client.id);
      }
    }
  }

  sendToUser(userId: string, event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.userId === userId) {
        try {
          client.res.write(payload);
        } catch (err) {
          this.clients.delete(client.id);
        }
      }
    }
  }

  sendToRole(role: UserRole, event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.role === role) {
        try {
          client.res.write(payload);
        } catch (err) {
          this.clients.delete(client.id);
        }
      }
    }
  }

  sendToHospital(hospitalId: string, event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.role === 'admin' || (client.role === 'hospital' && client.hospitalId === hospitalId)) {
        try {
          client.res.write(payload);
        } catch (err) {
          this.clients.delete(client.id);
        }
      }
    }
  }

  sendToPoliceStation(policeStationId: string, event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.role === 'admin' || (client.role === 'police' && client.policeStationId === policeStationId)) {
        try {
          client.res.write(payload);
        } catch (err) {
          this.clients.delete(client.id);
        }
      }
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }
}

export const sseManager = new SSEManager();
