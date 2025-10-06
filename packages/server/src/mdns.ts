import { Bonjour } from 'bonjour-service';
import { MDNS_SERVICE_TYPE } from '@localcast/shared';

export class MDNSService {
  private bonjour: any;
  private service: any;
  private port: number;

  constructor(port: number) {
    this.port = port;
    this.bonjour = new Bonjour();
  }

  start() {
    try {
      this.service = this.bonjour.publish({
        name: 'LocalCast Stream',
        type: MDNS_SERVICE_TYPE.replace('.local', ''),
        port: this.port,
        txt: {
          version: '0.1.0',
          protocol: 'webrtc'
        }
      });

      console.log(`📡 mDNS broadcasting as: ${MDNS_SERVICE_TYPE}`);
    } catch (err) {
      console.error('Failed to start mDNS service:', err);
    }
  }

  stop() {
    if (this.service) {
      this.service.stop();
      this.bonjour.destroy();
      console.log('mDNS service stopped');
    }
  }
}
